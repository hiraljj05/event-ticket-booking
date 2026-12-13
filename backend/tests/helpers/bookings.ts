import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from './auth';

const app = createApp();

/** POST /api/events/:id/book, optionally unauthenticated (token = null). */
export function book(token: string | null, eventId: number | string, body: object = { tickets: 1 }) {
  const req = request(app).post(`/api/events/${eventId}/book`);
  return (token ? req.set('Authorization', bearer(token)) : req).send(body);
}

export async function seatsOf(eventId: number) {
  return (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
}

/** GET /api/bookings/me */
export function myBookings(token: string | null) {
  const req = request(app).get('/api/bookings/me');
  return token ? req.set('Authorization', bearer(token)) : req;
}

/** POST /api/bookings/:id/cancel */
export function cancel(token: string | null, bookingId: number | string) {
  const req = request(app).post(`/api/bookings/${bookingId}/cancel`);
  return token ? req.set('Authorization', bearer(token)) : req;
}

/** Inserts a booking straight into the DB (bypasses the API). */
export function createBookingInDb(data: {
  userId: number; eventId: number; tickets?: number; totalPrice?: number;
  status?: string; bookedAt?: Date;
}) {
  return prisma.booking.create({ data: { tickets: 1, totalPrice: 999, ...data } });
}