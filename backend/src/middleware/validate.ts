import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../errors/AppError';

/** Parses data against a Zod schema; throws a 400 AppError naming the first bad field. */
export function parseOrThrow<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    if (!issue) {
      throw new AppError(400, 'Invalid request');
    }
    const field = issue.path.join('.');
    throw new AppError(400, field ? `${field}: ${issue.message}` : issue.message);
  }
  return result.data;
}

/** Validates req.body against a schema and replaces it with the parsed (cleaned) value. */
export const validate = (schema: z.ZodType) => (req: Request, _res: Response, next: NextFunction) => {
  try {
    req.body = parseOrThrow(schema, req.body);
    next();
  } catch (err) {
    next(err);
  }
};