import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

export function parseAllowedOrigins(rawOrigin: string): string[] {
  return rawOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export function createSecurityHeadersMiddleware(nodeEnv: string) {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        frameSrc: ["'self'", 'https://www.youtube.com', 'https://www.youtube-nocookie.com'],
        connectSrc: ["'self'", 'https:', 'ws:', 'wss:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        ...(nodeEnv === 'production' ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
}

/**
 * CSRF origin verification for cookie-authenticated endpoints (/auth/refresh, /auth/logout).
 * When an Origin header is present, it must match the configured CORS allowlist.
 */
export function requireCsrfOriginCheck(allowedOrigins: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.includes(origin)) {
      res.status(403).json({ error: 'CSRF check failed: untrusted origin' });
      return;
    }
    next();
  };
}
