import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookTickets, cancelBooking, fetchMyBookings } from './bookings';
import { apiRequest } from './client';

vi.mock('./client', () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  vi.mocked(apiRequest).mockReset();
});

describe('bookings API', () => {
  it('bookTickets posts the ticket count to the event', async () => {
    await bookTickets(7, 3);

    expect(apiRequest).toHaveBeenCalledWith('/api/events/7/book', {
      method: 'POST',
      body: { tickets: 3 },
    });
  });

  it('fetchMyBookings requests the logged-in user bookings', async () => {
    await fetchMyBookings();

    expect(apiRequest).toHaveBeenCalledWith('/api/bookings/me');
  });

  it('cancelBooking posts to the cancel endpoint', async () => {
    await cancelBooking(12);

    expect(apiRequest).toHaveBeenCalledWith('/api/bookings/12/cancel', { method: 'POST' });
  });
});