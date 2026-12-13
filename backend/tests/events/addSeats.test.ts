import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, createUser } from '../helpers/auth';
import { book, seatsOf } from '../helpers/bookings';
import { resetDatabase } from '../helpers/db';
import { createEventInDb } from '../helpers/events';

const app = createApp();

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

const addSeats = (token: string | null, id: number | string, body: object = { seats: 10 }) => {
  const req = request(app).post(`/api/events/${id}/add-seats`);
  return (token ? req.set('Authorization', bearer(token)) : req).send(body);
};

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats and returns the updated event', async () => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb({ seatsAvailable: 100 });

    const res = await addSeats(token, event.id, { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(150);
    expect(await seatsOf(event.id)).toBe(150);
  });

  it('makes a sold-out event bookable again', async () => {
    const admin = await createUser({ role: 'admin' });
    const buyer = await createUser();
    const event = await createEventInDb({ seatsAvailable: 0 });

    await addSeats(admin.token, event.id, { seats: 5 });
    const res = await book(buyer.token, event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(3);
  });

  it('rejects an unauthenticated request with 401', async () => {
    const event = await createEventInDb();
    expect((await addSeats(null, event.id)).status).toBe(401);
  });

  it('rejects a non-admin with 403 and changes nothing', async () => {
    const { token } = await createUser({ role: 'user' });
    const event = await createEventInDb({ seatsAvailable: 100 });

    const res = await addSeats(token, event.id, { seats: 10 });

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it.each([
    ['zero', { seats: 0 }],
    ['negative', { seats: -5 }],
    ['fractional', { seats: 2.5 }],
    ['a string', { seats: '10' }],
    ['null', { seats: null }],
    ['missing', {}],
  ])('rejects a seat count that is %s with 400 and changes nothing', async (_label, body) => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb({ seatsAvailable: 100 });

    const res = await addSeats(token, event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/seats/i);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('returns 404 for an unknown event', async () => {
    const { token } = await createUser({ role: 'admin' });
    expect((await addSeats(token, 999999)).status).toBe(404);
  });

  it('returns 400 for a malformed event id', async () => {
    const { token } = await createUser({ role: 'admin' });
    expect((await addSeats(token, 'abc')).status).toBe(400);
  });
});