import { prisma } from '../../src/lib/prisma';
import { createUser } from '../helpers/auth';
import { book, seatsOf } from '../helpers/bookings';
import { resetDatabase } from '../helpers/db';
import { createEventInDb } from '../helpers/events';

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

describe('booking business rules', () => {
  it.each([
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -2 }],
    ['fractional', { tickets: 1.5 }],
    ['a string', { tickets: '2' }],
    ['null', { tickets: null }],
    ['missing', {}],
  ])('rejects a ticket count that is %s with 400 and changes nothing', async (_label, body) => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 10 });

    const res = await book(token, event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/tickets/i);
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects more tickets than seats available with 409 and changes nothing', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 5 });

    const res = await book(token, event.id, { tickets: 6 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/only 5 seats available/i);
    expect(await seatsOf(event.id)).toBe(5);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects booking a sold-out event with a clear error', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 0 });

    const res = await book(token, event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/sold out/i);
  });

  it('rejects booking an event that has already started, and changes nothing', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({
      dateTime: new Date(Date.now() - 60_000),
      seatsAvailable: 10,
    });

    const res = await book(token, event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already started/i);
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });
  it('never oversells when two requests race for the last seats', async () => {
    const first = await createUser();
    const second = await createUser();
    const event = await createEventInDb({ seatsAvailable: 5 });

    const results = await Promise.all([
        book(first.token, event.id, { tickets: 3 }),
        book(second.token, event.id, { tickets: 3 }),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await seatsOf(event.id)).toBe(2);
    expect(await prisma.booking.count()).toBe(1);
  });
});