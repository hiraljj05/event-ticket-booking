import { prisma } from '../../src/lib/prisma';

/** Empties all tables, children first so foreign keys don't block the deletes. */
export async function resetDatabase() {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}