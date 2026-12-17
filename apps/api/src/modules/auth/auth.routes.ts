import {
  API_PREFIX,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@focusly/shared';
import { Router, type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { parseAllowedOrigins, requireCsrfOriginCheck } from '../../middleware/security.js';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from './auth.middleware.js';
import { AuthService, HttpError } from './auth.service.js';

export const REFRESH_COOKIE_NAME = 'focusly_refresh_token';

function setRefreshCookie(res: Response, token: string, env: ApiEnv): void {
  const isSecure = env.NODE_ENV === 'production' || env.NODE_ENV === 'staging';
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: `${API_PREFIX}/auth`,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: Response, env: ApiEnv): void {
  const isSecure = env.NODE_ENV === 'production' || env.NODE_ENV === 'staging';
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: `${API_PREFIX}/auth`,
  });
}

export function createAuthRouter(
  authService: AuthService,
  env: ApiEnv,
  onUserAuthenticated?: (userId: string, email: string) => Promise<void>,
): Router {
  const router = Router();

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 1000 : 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication requests, please try again later' },
  });

  router.use(authRateLimiter);

  const handleError = (err: unknown, res: Response, next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    next(err);
  };

  router.post(
    '/register',
    validateBody(registerSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await authService.register(req.body);
        if (onUserAuthenticated) {
          await onUserAuthenticated(result.user.id, result.user.email).catch((err) => {
            console.warn('[auth/register] onUserAuthenticated failed:', err);
          });
        }
        res.status(201).json(result);
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/verify-email',
    validateBody(verifyEmailSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await authService.verifyEmail(req.body);
        res.status(200).json(result);
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/login',
    validateBody(loginSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { auth, refreshToken } = await authService.login(req.body);
        if (onUserAuthenticated) {
          await onUserAuthenticated(auth.user.id, auth.user.email).catch((err) => {
            console.warn('[auth/login] onUserAuthenticated failed:', err);
          });
        }
        setRefreshCookie(res, refreshToken, env);
        res.status(200).json(auth);
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  const csrfGuard = requireCsrfOriginCheck(parseAllowedOrigins(env.WEB_ORIGIN));

  router.post('/refresh', csrfGuard, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
      const { auth, refreshToken } = await authService.refresh(rawToken);
      if (onUserAuthenticated) {
        await onUserAuthenticated(auth.user.id, auth.user.email).catch((err) => {
          console.warn('[auth/refresh] onUserAuthenticated failed:', err);
        });
      }
      setRefreshCookie(res, refreshToken, env);
      res.status(200).json(auth);
    } catch (err) {
      handleError(err, res, next);
    }
  });

  router.post('/logout', csrfGuard, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
      await authService.logout(rawToken);
      clearRefreshCookie(res, env);
      res.status(200).json({ loggedOut: true });
    } catch (err) {
      handleError(err, res, next);
    }
  });

  router.post(
    '/forgot-password',
    validateBody(forgotPasswordSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await authService.forgotPassword(req.body.email);
        res.status(200).json({
          message: 'If an account exists for that email, a password reset link has been sent.',
          ...result,
        });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/reset-password',
    validateBody(resetPasswordSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        await authService.resetPassword(req.body);
        clearRefreshCookie(res, env);
        res.status(200).json({ reset: true });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.get(
    '/me',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const user = await authService.getMe(req.auth!.userId);
        res.status(200).json({ user });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  // RBAC verification endpoint for admin role checks
  router.get(
    '/admin-check',
    requireAuth(env),
    requireRole('admin'),
    (_req: AuthenticatedRequest, res: Response) => {
      res.status(200).json({ ok: true });
    },
  );

  // Optional Google Identity Services boundary (never fakes unconfigured OAuth)
  router.get('/google/status', (_req: Request, res: Response) => {
    res.status(200).json({
      configured: Boolean(env.GOOGLE_CLIENT_ID.trim()),
    });
  });

  router.post('/google', (_req: Request, res: Response) => {
    if (!env.GOOGLE_CLIENT_ID.trim()) {
      res.status(501).json({
        error: 'Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
      });
      return;
    }
    res.status(501).json({
      error: 'Google Identity Services verification requires configured OAuth client.',
    });
  });

  return router;
}
