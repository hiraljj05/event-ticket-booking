import { prisma } from '../../src/lib/prisma';
import { createUser } from '../helpers/auth';
import { createBookingInDb, myBookings } from '../helpers/bookings';
import { resetDatabase } from '../helpers/db';
import { createEventInDb } from '../helpers/events';

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

type BookingView = { id: number; status: string; canCancel: boolean; event: { code: string } };

describe('GET /api/bookings/me', () => {
  it('rejects an unauthenticated request with 401', async () => {
    expect((await myBookings(null)).status).toBe(401);
  });

  it('returns an empty list when the user has no bookings', async () => {
    const { token } = await createUser();

    const res = await myBookings(token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns only the logged-in user's bookings", async () => {
    const me = await createUser();
    const someoneElse = await createUser();
    const event = await createEventInDb();
    const mine = await createBookingInDb({ userId: me.user.id, eventId: event.id });
    await createBookingInDb({ userId: someoneElse.user.id, eventId: event.id });

    const res = await myBookings(me.token);

    expect(res.body.map((b: BookingView) => b.id)).toEqual([mine.id]);
  });

  it('lists newest first and includes event details', async () => {
    const { user, token } = await createUser();
    const first = await createEventInDb({ code: 'A', name: 'First Show' });
    const second = await createEventInDb({ code: 'B', name: 'Second Show' });
    const older = await createBookingInDb({
      userId: user.id, eventId: first.id, bookedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    });
    const newer = await createBookingInDb({ userId: user.id, eventId: second.id });

    const res = await myBookings(token);

    expect(res.body.map((b: BookingView) => b.id)).toEqual([newer.id, older.id]);
    expect(res.body[0]).toMatchObject({
      tickets: 1,
      totalPrice: 999,
      status: 'confirmed',
      event: { code: 'B', name: 'Second Show', venue: 'City Arena', category: 'concert' },
    });
    expect(res.body[0].event.dateTime).toBeDefined();
  });

  it('flags which bookings can still be cancelled', async () => {
    const { user, token } = await createUser();
    const upcoming = await createEventInDb({ code: 'UP' });
    const started = await createEventInDb({ code: 'STARTED', dateTime: new Date(Date.now() - 60_000) });
    await createBookingInDb({ userId: user.id, eventId: upcoming.id });
    await createBookingInDb({ userId: user.id, eventId: upcoming.id, status: 'cancelled' });
    await createBookingInDb({ userId: user.id, eventId: started.id });

    const res = await myBookings(token);

    const summary = res.body.map((b: BookingView) => [b.event.code, b.status, b.canCancel]);
    expect(summary).toEqual(
      expect.arrayContaining([
        ['UP', 'confirmed', true],
        ['UP', 'cancelled', false],
        ['STARTED', 'confirmed', false],
      ]),
    );
  });
});