import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { BookingStatus } from '../domain/bookingStatus';

export interface NewBooking {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
}

export const bookingRepository = {
  create: (data: NewBooking, db: Prisma.TransactionClient = prisma) =>
    db.booking.create({ data }),

  findByUser: (userId: number) =>
    prisma.booking.findMany({
      where: { userId },
      include: {
        event: {
          select: {
            id: true,
            code: true,
            name: true,
            venue: true,
            category: true,
            dateTime: true,
          },
        },
      },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    }),
    findByIdWithEvent: (id: number, db: Prisma.TransactionClient = prisma) =>
  db.booking.findUnique({ where: { id }, include: { event: true } }),

  markCancelled: async (id: number, cancelledAt: Date, db: Prisma.TransactionClient = prisma) => {
    const { count } = await db.booking.updateMany({
      where: { id, status: BookingStatus.Confirmed },
      data: { status: BookingStatus.Cancelled, cancelledAt },
    });
    return count === 1;
  },
};