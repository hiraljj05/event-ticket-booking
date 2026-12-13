import { Response } from 'express';
import { AppError } from '../../src/errors/AppError';
import { AuthRequest } from '../../src/middleware/authenticate';
import { requireAdmin } from '../../src/middleware/requireAdmin';

function run(user?: { id: number; role: string }) {
  const next = jest.fn();
  requireAdmin({ user } as AuthRequest, {} as Response, next);
  return next;
}

describe('requireAdmin', () => {
  it('allows an admin through', () => {
    expect(run({ id: 1, role: 'admin' })).toHaveBeenCalledWith();
  });

  it('blocks a regular user with 403', () => {
    const err = run({ id: 1, role: 'user' }).mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect(err.status).toBe(403);
  });

  it('blocks an unauthenticated request with 401', () => {
    const err = run(undefined).mock.calls[0][0];
    expect(err.status).toBe(401);
  });
});