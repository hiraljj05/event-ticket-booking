import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, createUser } from '../helpers/auth';
import { createEventInDb } from '../helpers/events';
import { createBookingInDb } from '../helpers/bookings';
import { resetDatabase } from '../helpers/db';

const app = createApp();

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

const del = (token: string, id: number | string) =>
  request(app).delete(`/api/events/${id}`).set('Authorization', bearer(token));

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event (204)', async () => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb();

    const res = await del(token, event.id);

    expect(res.status).toBe(204);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
  });

  it('returns 404 for an unknown event', async () => {
    const { token } = await createUser({ role: 'admin' });
    expect((await del(token, 999999)).status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const { token } = await createUser({ role: 'admin' });
    expect((await del(token, 'abc')).status).toBe(400);
  });

  it('rejects a non-admin with 403 and keeps the event', async () => {
    const { token } = await createUser({ role: 'user' });
    const event = await createEventInDb();

    const res = await del(token, event.id);

    expect(res.status).toBe(403);
    expect(await prisma.event.count()).toBe(1);
  });
  it('refuses to delete an event that has bookings (409) and keeps it', async () => {
  const { token } = await createUser({ role: 'admin' });
  const { user } = await createUser();
  const event = await createEventInDb();
  await createBookingInDb({ userId: user.id, eventId: event.id });

  const res = await del(token, event.id);

  expect(res.status).toBe(409);
  expect(res.body.error).toMatch(/bookings/i);
  expect(await prisma.event.count()).toBe(1);
});
});
export async function deleteEvent(id: number) {
  try {
    await eventRepository.delete(id);
  } catch (err) {
    translateDbError(err);
  }
}













