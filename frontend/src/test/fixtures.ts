import type { EventItem } from '../api/types';
import type { BookingWithEvent } from '../api/types';

export function makeBooking(overrides: Partial<BookingWithEvent> = {}): BookingWithEvent {
  return {
    id: 1,
    userId: 1,
    eventId: 1,
    tickets: 2,
    totalPrice: 3000,
    status: 'confirmed',
    bookedAt: '2026-12-10T10:00:00.000Z',
    cancelledAt: null,
    canCancel: true,
    event: {
      id: 1,
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      dateTime: '2099-01-15T12:00:00.000Z',
    },
    ...overrides,
  };
}
/** A valid event far in the future. Override any field per test. */
export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    code: 'ROCK-1',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    dateTime: '2099-01-15T12:00:00.000Z',
    price: 1500,
    seatsAvailable: 50,
    ...overrides,
  };
}