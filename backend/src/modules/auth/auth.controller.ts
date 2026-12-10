import { Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response";
import { validateDto } from "../../utils/validation";
import { LoginDto, LogoutDto, RefreshDto, RegisterDto } from "./auth.dtos";
import { ForgotPasswordDto, ResetPasswordDto } from "./password-reset.dtos";
import { authService } from "./auth.service";
import { passwordResetService } from "./password-reset.service";

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const dto = await validateDto(RegisterDto, req.body);
    sendSuccess(res, await authService.register(dto), "Registration successful", 201);
  },

  async login(req: Request, res: Response): Promise<void> {
    const dto = await validateDto(LoginDto, req.body);
    sendSuccess(res, await authService.login(dto), "Login successful");
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const dto = await validateDto(RefreshDto, req.body);
    sendSuccess(res, await authService.refresh(dto), "Token refreshed");
  },

  async logout(req: Request, res: Response): Promise<void> {
    const dto = await validateDto(LogoutDto, req.body);
    sendSuccess(res, await authService.logout(dto), "Logout successful");
  },

  async logoutAll(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await authService.logoutAll(req.user!), "All sessions revoked");
  },

  async forgotPassword(req: Request, res: Response): Promise<void> {
    const dto = await validateDto(ForgotPasswordDto, req.body);
    const result = await passwordResetService.forgotPassword(dto);
    // In development, log the token to console for testing purposes
    // In production, never expose the token
    if ((result as any).devResetToken && process.env.NODE_ENV === "development") {
      console.log(`[DEV] Password reset token for ${dto.email}:`, (result as any).devResetToken);
    }
    sendSuccess(res, { message: result.message }, "If your email is registered, you will receive a password reset link");
  },

  async resetPassword(req: Request, res: Response): Promise<void> {
    const dto = await validateDto(ResetPasswordDto, req.body);
    const result = await passwordResetService.resetPassword(dto);
    sendSuccess(res, { user: result.user }, "Password has been reset successfully");
  }
};
