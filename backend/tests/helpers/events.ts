import { prisma } from '../../src/lib/prisma';

const DAY = 24 * 60 * 60 * 1000;
export const inDays = (n: number) => new Date(Date.now() + n * DAY);

let counter = 0;

/** A valid API request body for creating an event. Override any field per test. */
export function eventInput(overrides: Record<string, unknown> = {}) {
  counter++;
  return {
    code: `EVT-${counter}`,
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    dateTime: inDays(7).toISOString(),
    price: 999,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Inserts an event straight into the DB (bypasses the API). */
export function createEventInDb(
  overrides: Partial<{
    code: string; name: string; venue: string; category: string;
    dateTime: Date; price: number; seatsAvailable: number;
  }> = {},
) {
  counter++;
  return prisma.event.create({
    data: {
      code: `DB-${counter}`,
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      dateTime: inDays(7),
      price: 999,
      seatsAvailable: 100,
      ...overrides,
    },
  });
}