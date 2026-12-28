import { Request, Response, NextFunction } from "express";
import { User, type UserRole } from "../models/User";
import { verifyAccessToken } from "../utils/jwt";
import { Errors } from "../utils/errors";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isEmailVerified: boolean;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      rawBody?: Buffer;
    }
  }
}

export function extractBearerOrCookieToken(req: Request): string | null {
  const cookieToken = req.cookies?.fh_access_token;
  if (typeof cookieToken === "string" && cookieToken.trim()) return cookieToken.trim();
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return null;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerOrCookieToken(req);
    if (!token) return next(Errors.unauthorized("Please sign in to continue"));

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select("name email role isActive isEmailVerified tokenVersion").lean();
    if (!user || !user.isActive) return next(Errors.unauthorized("Account is inactive or no longer exists"));
    if (user.tokenVersion !== payload.tokenVersion) {
      return next(Errors.unauthorized("Session has expired. Please sign in again."));
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    };
    return next();
  } catch {
    return next(Errors.unauthorized("Invalid or expired authentication token"));
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerOrCookieToken(req);
  if (!token) return next();
  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select("name email role isActive isEmailVerified tokenVersion").lean();
    if (user && user.isActive && user.tokenVersion === payload.tokenVersion) {
      req.user = {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      };
    }
  } catch {
    // Optional auth ignores expired tokens.
  }
  return next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(Errors.unauthorized("Please sign in to continue"));
    if (!roles.includes(req.user.role)) {
      return next(Errors.forbidden(`Requires one of the following roles: ${roles.join(", ")}`));
    }
    return next();
  };
}
