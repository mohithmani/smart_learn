import type { UserRole } from '@focusly/shared';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { ZodSchema } from 'zod';
import type { ApiEnv } from '../../config/env.js';

export interface AuthContext {
  userId: string;
  email: string;
  roles: UserRole[];
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthContext;
}

interface JwtPayloadShape {
  sub?: string;
  email?: string;
  roles?: UserRole[];
}

/** Validates request body with Zod and returns 400 with field errors on failure. */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    req.body = parsed.data;
    next();
  };
}

/** Verifies short-lived JWT Bearer access token and attaches req.auth. */
export function requireAuth(env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayloadShape;
      if (!decoded.sub || !decoded.email || !Array.isArray(decoded.roles)) {
        res.status(401).json({ error: 'Invalid access token payload' });
        return;
      }
      req.auth = {
        userId: decoded.sub,
        email: decoded.email,
        roles: decoded.roles,
      };
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired access token' });
    }
  };
}

/** Enforces that the authenticated user holds at least one allowed role. */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const hasRole = req.auth.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }
    next();
  };
}

/** Enforces resource ownership unless caller has one of the bypass roles. */
export function requireOwnershipOrRole(
  getOwnerId: (req: AuthenticatedRequest) => string | undefined,
  ...bypassRoles: UserRole[]
) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const hasBypass = req.auth.roles.some((role) => bypassRoles.includes(role));
    if (hasBypass) {
      next();
      return;
    }
    const ownerId = getOwnerId(req);
    if (!ownerId || ownerId !== req.auth.userId) {
      res.status(403).json({ error: 'Forbidden: resource ownership required' });
      return;
    }
    next();
  };
}
