import bcrypt from "bcrypt";
import crypto from "crypto";
import { env } from "../../config/env";
import { badRequest, unauthorized, notFound } from "../../utils/http-error";
import { ForgotPasswordDto, ResetPasswordDto } from "./password-reset.dtos";
import { passwordResetRepository } from "./password-reset.repository";
import { authRepository } from "./auth.repository";
import { TokenService } from "./token.service";
import { Role } from "@prisma/client";
import { AuthenticatedUser } from "../../types/api";

interface PasswordResetTokens {
  resetToken: string;
}

function tokenHash(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function parseExpiration(value: string): Date {
  const match = value.match(/^(\d+)([smhd])$/);
  if (!match) {
    // Default to 1 hour for password reset tokens
    return new Date(Date.now() + 60 * 60 * 1000);
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = unit === "s" ? 1000 : unit === "m" ? 60_000 : unit === "h" ? 3_600_000 : 86_400_000;
  return new Date(Date.now() + amount * multiplier);
}

export const passwordResetService = {
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    // Find user by email
    const userRecord = await authRepository.findUserByEmail(dto.email.toLowerCase());

    // Always return the same message to prevent email enumeration
    // In a real app, you would send an email here
    if (!userRecord || !userRecord.isActive) {
      return { message: "If your email is registered, you will receive a password reset link" };
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = tokenHash(resetToken);
    const expiresAt = parseExpiration(env.PASSWORD_RESET_EXPIRES_IN || "1h");

    // Store token hash
    await passwordResetRepository.createToken(userRecord.id, tokenHash, expiresAt);

    // In a real application, you would send the resetToken via email
    // For this implementation, we return it in the response (NOT FOR PRODUCTION)
    // In production, remove the return of the token and implement actual email sending
    return {
      message: "If your email is registered, you will receive a password reset link",
      // For development/testing only - remove in production
      devResetToken: process.env.NODE_ENV === "development" ? resetToken : undefined
    };
  },

  async resetPassword(dto: ResetPasswordDto): Promise<{ user: AuthenticatedUser }> {
    const hash = tokenHash(dto.token);
    const stored = await passwordResetRepository.findToken(hash);

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw unauthorized("Invalid or expired reset token");
    }

    // Validate new password strength
    if (dto.password.length < 8) {
      throw badRequest("Password must be at least 8 characters long");
    }

    // Additional password strength checks could go here
    // For example: require uppercase, lowercase, number, special character

    // Hash new password
    const saltRounds = parseInt(env.BCRYPT_SALT_ROUNDS || "12", 10);
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    // Update user password
    await authRepository.updateUserPassword(stored.userId, passwordHash);

    // Revoke the reset token
    await passwordResetRepository.revokeToken(hash);

    // Optionally, revoke all existing sessions for security
    // await authRepository.revokeAllUserRefreshTokens(stored.userId);

    // Get updated user
    const updatedUser = await authRepository.findUserById(stored.userId);
    if (!updatedUser) {
      throw notFound("User not found");
    }

    const user = TokenService.toAuthenticatedUser(updatedUser);
    return { user };
  }
};