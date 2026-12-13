import { AppError } from '../errors/AppError';
import { prisma } from '../lib/prisma';
import { bookingRepository } from '../repositories/booking.repository';
import { eventRepository } from '../repositories/event.repository';
import { BookingStatus } from '../domain/bookingStatus';
const toMoney = (amount: number) => Math.round(amount * 100) / 100;

export function bookTickets(userId: number, eventId: number, tickets: number) {
  return prisma.$transaction(async (tx) => {
    const event = await eventRepository.findById(eventId, tx);
    if (!event) throw new AppError(404, 'Event not found');
    if (event.dateTime <= new Date()) throw new AppError(409, 'Event has already started');
    if (event.seatsAvailable === 0) throw new AppError(409, 'Event is sold out');
    if (tickets > event.seatsAvailable) {
    throw new AppError(409, `Only ${event.seatsAvailable} seats available`);
    }

    const reserved = await eventRepository.reserveSeats(eventId, tickets, tx);
    if (!reserved) throw new AppError(409, 'Not enough seats available');

    return bookingRepository.create(
      { userId, eventId, tickets, totalPrice: toMoney(event.price * tickets) },
      tx,
    );
  });
}
export async function listUserBookings(userId: number) {
  const now = new Date();
  const bookings = await bookingRepository.findByUser(userId);

  return bookings.map((booking) => ({
    ...booking,
    canCancel:
      booking.status === BookingStatus.Confirmed &&
      booking.event.dateTime > now,
  }));
}
export function cancelBooking(userId: number, bookingId: number) {
  return prisma.$transaction(async (tx) => {
    const booking = await bookingRepository.findByIdWithEvent(bookingId, tx);
    if (!booking) throw new AppError(404, 'Booking not found');
    if (booking.userId !== userId) throw new AppError(403, 'You can only cancel your own bookings');
    if (booking.status === BookingStatus.Cancelled) throw new AppError(409, 'Booking is already cancelled');

    const { event, ...record } = booking;
    const now = new Date();
    if (event.dateTime <= now) throw new AppError(409, 'Event has already started');

    // Guarded update: if a concurrent request cancelled it first, this changes
    // nothing and we stop before returning the seats a second time.
    const cancelled = await bookingRepository.markCancelled(bookingId, now, tx);
    if (!cancelled) throw new AppError(409, 'Booking is already cancelled');

    await eventRepository.addSeats(booking.eventId, booking.tickets, tx);

    return { ...record, status: BookingStatus.Cancelled, cancelledAt: now };
  });
}