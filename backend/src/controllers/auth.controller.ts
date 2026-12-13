import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import * as authService from '../services/auth.service';
import { registerSchema } from '../validation/auth.schemas';
import { AuthRequest } from '../middleware/authenticate';
import { loginSchema } from '../validation/auth.schemas';
export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.issues[0]?.message ?? 'Invalid request');
    }
    const user = await authService.register(parsed.data);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, parsed.error.issues[0]?.message ?? 'Invalid request');
    res.json(await authService.login(parsed.data));
  } catch (err) {
    next(err);
  }
}

export async function me(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    res.json(await authService.getProfile(req.user!.id));
  } catch (err) {
    next(err);
  }
}