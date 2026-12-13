import { NextFunction, Request, Response } from 'express';
import { IOrganization, Organization } from '../models/Organization';
import { IUser, User, UserRole } from '../models/User';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/auth';

export interface AuthContext {
  user: IUser;
  organization: IOrganization;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

/**
 * Verifies JWT, loads the live User & Organization from MongoDB,
 * and rejects inactive, suspended, or forged sessions.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      res.status(401).json({ status: 'error', message: 'Authentication required' });
      return;
    }

    const decoded = verifyAuthToken(token);
    const user = await User.findById(decoded.sub);
    if (!user || user.status !== 'active') {
      res.status(401).json({ status: 'error', message: 'Invalid or inactive user session' });
      return;
    }

    const organization = await Organization.findById(user.organizationId);
    if (!organization || organization.status !== 'active') {
      res.status(403).json({ status: 'error', message: 'Organization is unavailable' });
      return;
    }

    req.auth = { user, organization };
    next();
  } catch {
    res.status(401).json({ status: 'error', message: 'Invalid or expired authentication token' });
  }
}

/**
 * Enforces Role-Based Access Control on protected backend routes.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ status: 'error', message: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.auth.user.role)) {
      res.status(403).json({
        status: 'error',
        message: 'Forbidden: insufficient permissions for this resource',
      });
      return;
    }

    next();
  };
}
