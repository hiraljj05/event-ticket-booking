import { NextFunction, Response } from 'express';
import { AppError } from '../errors/AppError';
import { AuthRequest } from './authenticate';

/** Must run after `authenticate`. Only lets admins through. */
export function requireAdmin(req: AuthRequest, _res: Response, next: NextFunction) {
  if (!req.user) return next(new AppError(401, 'Authentication required'));
  if (req.user.role !== 'admin') return next(new AppError(403, 'Admin access required'));
  next();
}