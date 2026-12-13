import bcrypt from 'bcryptjs';
import { prisma } from '../../src/lib/prisma';
import { signToken } from '../../src/services/token.service';

/** Inserts a user directly into the DB and returns it with a ready-to-use token. */
export async function createUser(overrides: { email?: string; role?: string; password?: string } = {}) {
  const password = overrides.password ?? 'Password123';
  const user = await prisma.user.create({
    data: {
      name: 'Test User',
      email: overrides.email ?? `user${Date.now()}${Math.random()}@example.com`,
      passwordHash: await bcrypt.hash(password, 4), // low cost keeps tests fast
      role: overrides.role ?? 'user',
    },
  });
  return { user, password, token: signToken({ id: user.id, role: user.role }) };
}
export const bearer = (token: string) => `Bearer ${token}`;
