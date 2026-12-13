import { prisma } from '../../src/lib/prisma';
import { createUser } from '../helpers/auth';
import { book, seatsOf } from '../helpers/bookings';
import { resetDatabase } from '../helpers/db';
import { createEventInDb } from '../helpers/events';

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/events/:id/book', () => {
  it('rejects an unauthenticated request with 401', async () => {
    const event = await createEventInDb();

    const res = await book(null, event.id);

    expect(res.status).toBe(401);
  });

  it('books tickets and returns the confirmed booking', async () => {
    const { user, token } = await createUser();
    const event = await createEventInDb({ price: 999 });

    const res = await book(token, event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 1998,
      status: 'confirmed',
    });
    expect(res.body.id).toBeDefined();
    expect(new Date(res.body.bookedAt).getTime()).not.toBeNaN();
    expect(await prisma.booking.count()).toBe(1);
  });

  it('decreases the seats available by the number of tickets', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 100 });

    await book(token, event.id, { tickets: 2 });

    expect(await seatsOf(event.id)).toBe(98);
  });

  it('lets a user book every remaining seat', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 3 });

    const res = await book(token, event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('rounds the total price to 2 decimal places', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ price: 19.99 });

    const res = await book(token, event.id, { tickets: 3 });

    expect(res.body.totalPrice).toBe(59.97);
  });

  it('keeps the price from the time of booking if the event price changes later', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ price: 500 });
    await book(token, event.id, { tickets: 2 });

    await prisma.event.update({ where: { id: event.id }, data: { price: 900 } });

    const stored = await prisma.booking.findFirstOrThrow();
    expect(stored.totalPrice).toBe(1000);
  });

  it('returns 404 for an unknown event', async () => {
    const { token } = await createUser();

    const res = await book(token, 999999);

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('returns 400 for a malformed event id', async () => {
    const { token } = await createUser();

    const res = await book(token, 'abc');

    expect(res.status).toBe(400);
  });
});