import { apiRequest } from './client';
import type { Booking, BookingWithEvent } from './types';

export const bookTickets = (eventId: number, tickets: number) =>
  apiRequest<Booking>(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } });

export const fetchMyBookings = () => apiRequest<BookingWithEvent[]>('/api/bookings/me');

export const cancelBooking = (bookingId: number) =>
  apiRequest<Booking>(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });