import { prisma } from '../lib/prisma';

export const userRepository = {
  findByEmail: (email: string) => prisma.user.findUnique({ where: { email } }),
  findById: (id: number) => prisma.user.findUnique({ where: { id } }),

  create: (data: { name: string; email: string; passwordHash: string }) =>
    prisma.user.create({ data }),
};
