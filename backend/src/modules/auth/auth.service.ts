import bcrypt from "bcrypt";
import { Role } from "@prisma/client";
import { env } from "../../config/env";
import { AuthenticatedUser } from "../../types/api";
import { badRequest, unauthorized } from "../../utils/http-error";
import { LoginDto, LogoutDto, RefreshDto, RegisterDto } from "./auth.dtos";
import { authRepository } from "./auth.repository";
import { TokenService } from "./token.service";

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface AuthResult extends AuthTokens {
  user: AuthenticatedUser;
}

export const authService = {
  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await authRepository.findUserByEmail(dto.email.toLowerCase());
    if (existing) {
      throw badRequest("Email is already registered");
    }

    // Use configurable salt rounds, default to 12 if not set
    const saltRounds = parseInt(env.BCRYPT_SALT_ROUNDS || "12", 10);
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    // For security, self-registration only allows SALES role
    // Admin creation of other roles should be done through admin endpoints
    const created = await authRepository.createUser({
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      role: Role.SALES // Default to SALES for self-registration
    });
    const user = TokenService.toAuthenticatedUser(created);
    return { user, ...(await TokenService.issueTokens(user, authRepository)) };
  },

  async login(dto: LoginDto): Promise<AuthResult> {
    const userRecord = await authRepository.findUserByEmail(dto.email.toLowerCase());
    if (!userRecord || !userRecord.isActive) {
      throw unauthorized("Invalid credentials");
    }

    const validPassword = await bcrypt.compare(dto.password, userRecord.passwordHash);
    if (!validPassword) {
      throw unauthorized("Invalid credentials");
    }

    const user = TokenService.toAuthenticatedUser(userRecord);
    return { user, ...(await TokenService.issueTokens(user, authRepository)) };
  },

  async refresh(dto: RefreshDto): Promise<AuthResult> {
    const decoded = TokenService.verifyRefreshToken(dto.refreshToken);
    const hash = TokenService.tokenHash(dto.refreshToken);
    const stored = await authRepository.findRefreshToken(hash);

    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || stored.userId !== decoded.sub || !stored.user.isActive) {
      throw unauthorized("Refresh token is no longer valid");
    }

    await authRepository.revokeRefreshToken(hash);
    const user = TokenService.toAuthenticatedUser(stored.user);
    return { user, ...(await TokenService.issueTokens(user, authRepository)) };
  },

  async logout(dto: LogoutDto): Promise<{ revoked: boolean }> {
    const hash = TokenService.tokenHash(dto.refreshToken);
    await authRepository.revokeRefreshToken(hash);
    return { revoked: true };
  },

  async logoutAll(user: AuthenticatedUser): Promise<{ revoked: boolean }> {
    await authRepository.revokeAllUserRefreshTokens(user.id);
    return { revoked: true };
  }
};
