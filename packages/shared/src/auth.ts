import { z } from 'zod';
import { USER_ROLES } from './roles.js';

export const passwordSchema = z
  .string()
  .min(1, 'Password is required')
  .max(128, 'Password must be at most 128 characters');

export const normalizedEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Valid email is required');

export const registerSchema = z.object({
  email: normalizedEmailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80),
  locale: z.string().trim().min(2).max(16).default('en'),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16, 'Verification token is required'),
});

export const loginSchema = z.object({
  email: normalizedEmailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: normalizedEmailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Reset token is required'),
  newPassword: passwordSchema,
});

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string(),
  roles: z.array(z.enum(USER_ROLES)).min(1),
  emailVerified: z.boolean(),
  locale: z.string(),
});

export const authResponseSchema = z.object({
  accessToken: z.string(),
  user: authUserSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
