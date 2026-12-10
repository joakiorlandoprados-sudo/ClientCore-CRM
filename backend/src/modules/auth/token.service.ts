import { Role } from "@prisma/client";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { AuthenticatedUser } from "../../types/api";
import { unauthorized } from "../../utils/http-error";

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface AuthResult extends AuthTokens {
  user: AuthenticatedUser;
}

interface RefreshPayload extends jwt.JwtPayload {
  sub: string;
  tokenType: "refresh";
}

/**
 * Token service handles all JWT token operations
 * Separated from auth service for better separation of concerns
 */
export class TokenService {
  /**
   * Generate access token for user
   */
  static signAccessToken(user: AuthenticatedUser): string {
    return jwt.sign(
      { email: user.email, role: user.role },
      env.jwtAccessSecret,
      { subject: user.id, expiresIn: env.jwtAccessExpiresIn as jwt.SignOptions["expiresIn"] }
    );
  }

  /**
   * Generate refresh token for user
   */
  static signRefreshToken(userId: string): string {
    return jwt.sign(
      { tokenType: "refresh" },
      env.jwtRefreshSecret,
      { subject: userId, expiresIn: env.jwtRefreshExpiresIn as jwt.SignOptions["expiresIn"] }
    );
  }

  /**
   * Convert user object to AuthenticatedUser interface
   */
  static toAuthenticatedUser(user: { id: string; name: string; email: string; role: Role; isActive?: boolean }): AuthenticatedUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };
  }

  /**
   * Issue both access and refresh tokens
   */
  static async issueTokens(user: AuthenticatedUser, authRepository: any): Promise<AuthTokens> {
    const accessToken = this.signAccessToken(user);
    const refreshToken = this.signRefreshToken(user.id);

    // Hash and store refresh token
    const tokenHash = this.tokenHash(refreshToken);
    const expiresAt = this.parseExpiration(env.jwtRefreshExpiresIn);

    await authRepository.createRefreshToken(user.id, tokenHash, expiresAt);

    return { accessToken, refreshToken };
  }

  /**
   * Verify refresh token and return payload
   */
  static verifyRefreshToken(token: string): RefreshPayload {
    const decoded = jwt.verify(token, env.jwtRefreshSecret);
    if (typeof decoded === "string" || decoded.tokenType !== "refresh" || typeof decoded.sub !== "string") {
      throw unauthorized("Invalid refresh token");
    }
    return decoded as RefreshPayload;
  }

  /**
   * Create SHA-256 hash of token
   */
  static tokenHash(token: string): string {
    return require("crypto").createHash("sha256").update(token).digest("hex");
  }

  /**
   * Parse expiration string (e.g., "15m", "7d") to Date
   * Simple implementation without external dependencies
   */
  static parseExpiration(value: string): Date {
    const match = value.match(/^(\d+)([smhd])$/);
    if (!match) {
      // Default to 7 days if format invalid
      return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }

    const amount = Number(match[1]);
    const unit = match[2];
    const multiplier = unit === "s" ? 1000 : unit === "m" ? 60_000 : unit === "h" ? 3_600_000 : 86_400_000;
    return new Date(Date.now() + amount * multiplier);
  }
}