import type { Request, RequestHandler } from 'express';

import { looksLikeDeviceToken } from '../lib/tokens.js';
import { authenticateToken, type AuthContext } from '../services/auth-service.js';
import { ApiError } from './error-handler.js';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

const unauthorized = () =>
  new ApiError(401, 'UNAUTHORIZED', 'This device is not registered. Please restart the app.');

/** Requires `Authorization: Bearer <device token>` and attaches `req.auth`. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token || !looksLikeDeviceToken(token)) throw unauthorized();

  const auth = await authenticateToken(token);
  if (!auth) throw unauthorized();

  req.auth = auth;
  req.log = req.log.child({ userId: auth.userId });
  next();
};

/** For handlers behind `requireAuth`. Every data query must be scoped by this user id. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth) throw unauthorized();
  return req.auth;
}
