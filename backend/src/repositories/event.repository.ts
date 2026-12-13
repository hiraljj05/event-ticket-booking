// import { Prisma } from '@prisma/client';
// import { AppError } from '../errors/AppError';
// import { eventRepository } from './event.repository';
// import type {CreateEventInput,UpdateEventInput,} from '../validation/event.schemas';

// export const eventRepository = {
//   findUpcoming: (now: Date) =>prisma.event.findMany({ where: { dateTime: { gt: now } }, orderBy: { dateTime: 'asc' } }),
//   create: (data: CreateEventInput) => prisma.event.create({ data }),
//   update: (id: number, data: UpdateEventInput) => prisma.event.update({ where: { id }, data }),
//   delete: (id: number) => prisma.event.delete({ where: { id } }),
// };

// export async function deleteEvent(id: number) {
//   try {
//     await eventRepository.delete(id);
//   } catch (err) {
//     translateDbError(err);
//   }
// }



import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type {
  CreateEventInput,
  UpdateEventInput,
} from '../validation/event.schemas';

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export const eventRepository = {
  findUpcoming: (now: Date, filters: EventFilters = {}) =>
    prisma.event.findMany({
      where: {
        dateTime: {
          gt: now,
          gte: filters.startDate,
          lte: filters.endDate,
        },
        name: filters.name
          ? { contains: filters.name }
          : undefined,
        venue: filters.venue
          ? { contains: filters.venue }
          : undefined,
        category: filters.category,
        price: {
          gte: filters.minPrice,
          lte: filters.maxPrice,
        },
      },
      orderBy: { dateTime: 'asc' },
    }),

  findById: (id: number, db: Prisma.TransactionClient = prisma) =>
    db.event.findUnique({
      where: { id },
    }),

  /**
   * Atomically reserves seats.
   * Returns false if the event does not exist or insufficient seats remain.
   */
  reserveSeats: async (
    id: number,
    tickets: number,
    db: Prisma.TransactionClient = prisma,
  ) => {
    const { count } = await db.event.updateMany({
      where: {
        id,
        seatsAvailable: { gte: tickets },
      },
      data: {
        seatsAvailable: { decrement: tickets },
      },
    });

        return count === 1;
  },

  addSeats: (id: number, seats: number, db: Prisma.TransactionClient = prisma) =>
    db.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    }),

  create: (data: CreateEventInput) =>
    prisma.event.create({ data }),

  update: (id: number, data: UpdateEventInput) =>
    prisma.event.update({ where: { id }, data }),

  delete: (id: number) =>
    prisma.event.delete({ where: { id } }),
};
