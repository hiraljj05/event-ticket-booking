import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../errors/AppError';

/** Validates req.body against a Zod schema and replaces it with the parsed (cleaned) value. */
export const validate = (schema: z.ZodType) => (req: Request, _res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    return next(new AppError(400, field ? `${field}: ${issue.message}` : issue.message));
  }
  req.body = result.data;
  next();
};