import { AppError } from '../errors/AppError';

/** Parses a route id, rejecting anything that isn't a positive whole number. */
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'Invalid id');
  return id;
}