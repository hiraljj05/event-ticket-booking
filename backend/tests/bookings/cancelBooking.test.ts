import { prisma } from '../../src/lib/prisma';
import { createUser } from '../helpers/auth';
import { book, cancel, createBookingInDb, seatsOf } from '../helpers/bookings';
import { resetDatabase } from '../helpers/db';
import { createEventInDb } from '../helpers/events';

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/bookings/:id/cancel', () => {
  it('rejects an unauthenticated request with 401', async () => {
    expect((await cancel(null, 1)).status).toBe(401);
  });

  it('lets the owner cancel, marking the booking cancelled', async () => {
    const { user, token } = await createUser();
    const event = await createEventInDb();
    const booking = await createBookingInDb({ userId: user.id, eventId: event.id });

    const res = await cancel(token, booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: 'cancelled' });
    expect(res.body.cancelledAt).toBeDefined();
    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(stored.status).toBe('cancelled');
    expect(stored.cancelledAt).not.toBeNull();
  });

  it('returns the tickets to the seats available', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 10 });
    const booked = await book(token, event.id, { tickets: 3 });
    expect(await seatsOf(event.id)).toBe(7);

    await cancel(token, booked.body.id);

    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects cancelling a booking made by someone else (403) and changes nothing', async () => {
    const owner = await createUser();
    const intruder = await createUser();
    const event = await createEventInDb({ seatsAvailable: 10 });
    const booking = await createBookingInDb({ userId: owner.user.id, eventId: event.id });

    const res = await cancel(intruder.token, booking.id);

    expect(res.status).toBe(403);
    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(stored.status).toBe('confirmed');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it("does not let an admin cancel someone else's booking", async () => {
    const owner = await createUser();
    const admin = await createUser({ role: 'admin' });
    const event = await createEventInDb();
    const booking = await createBookingInDb({ userId: owner.user.id, eventId: event.id });

    expect((await cancel(admin.token, booking.id)).status).toBe(403);
  });

  it('rejects cancelling twice (409) and returns the seats only once', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 10 });
    const booked = await book(token, event.id, { tickets: 3 });
    await cancel(token, booked.body.id);

    const second = await cancel(token, booked.body.id);

    expect(second.status).toBe(409);
    expect(second.body.error).toMatch(/already cancelled/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects cancelling once the event has started (409) and keeps the booking', async () => {
    const { user, token } = await createUser();
    const event = await createEventInDb({ dateTime: new Date(Date.now() - 60_000), seatsAvailable: 10 });
    const booking = await createBookingInDb({ userId: user.id, eventId: event.id });

    const res = await cancel(token, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already started/i);
    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(stored.status).toBe('confirmed');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown booking', async () => {
    const { token } = await createUser();
    expect((await cancel(token, 999999)).status).toBe(404);
  });

  it('returns 400 for a malformed booking id', async () => {
    const { token } = await createUser();
    expect((await cancel(token, 'abc')).status).toBe(400);
  });

  it('returns the seats only once when two cancel requests race', async () => {
    const { token } = await createUser();
    const event = await createEventInDb({ seatsAvailable: 10 });
    const booked = await book(token, event.id, { tickets: 3 });

    const results = await Promise.all([cancel(token, booked.body.id), cancel(token, booked.body.id)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });
});