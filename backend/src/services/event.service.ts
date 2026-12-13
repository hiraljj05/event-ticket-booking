import { Prisma } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { eventRepository } from '../repositories/event.repository';
import type { CreateEventInput, UpdateEventInput } from '../validation/event.schemas';
import type { EventFilters } from '../repositories/event.repository';

/** Maps known database errors to clear API errors; rethrows anything else. */
function translateDbError(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') throw new AppError(409, 'Event code already exists');
    if (err.code === 'P2025') throw new AppError(404, 'Event not found');
    if (err.code === 'P2003') throw new AppError(409, 'Event has bookings and cannot be deleted');

  }
  throw err;
}

export async function createEvent(input: CreateEventInput) {
  try {
    return await eventRepository.create(input);
  } catch (err) {
    translateDbError(err);
  }
}
export async function deleteEvent(id: number) {
  try {
    await eventRepository.delete(id);
  } catch (err) {
    translateDbError(err);
  }
}
export async function updateEvent(id: number, input: UpdateEventInput) {
  try {
    return await eventRepository.update(id, input);
  } catch (err) {
    translateDbError(err);
  }
}
export function listUpcomingEvents() {
  return eventRepository.findUpcoming(new Date());
}
export function searchEvents(filters: EventFilters) {
  return eventRepository.findUpcoming(new Date(), filters);
}

export async function addSeats(id: number, seats: number) {
  try {
    const event = await eventRepository.findById(id);

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    return await eventRepository.addSeats(id, seats);
  } catch (err) {
    translateDbError(err);
  }
}

