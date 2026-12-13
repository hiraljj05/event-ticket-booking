import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { TokenPayload, verifyToken } from '../services/token.service';

/** A request that has passed through `authenticate`. */
export interface AuthRequest extends Request {
  user?: TokenPayload;
}

/** Requires a valid "Authorization: Bearer <jwt>" header and attaches the user to the request. */
export function authenticate(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required'));
  }

  try {
    req.user = verifyToken(header.slice('Bearer '.length));
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
}