import { Prisma } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { eventRepository } from '../repositories/event.repository';
import type { CreateEventInput, UpdateEventInput } from '../validation/event.schemas';

/** Maps known database errors to clear API errors; rethrows anything else. */
function translateDbError(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') throw new AppError(409, 'Event code already exists');
    if (err.code === 'P2025') throw new AppError(404, 'Event not found');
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
export function listUpcomingEvents() {
  return eventRepository.findUpcoming(new Date());
}
export async function updateEvent(id: number, input: UpdateEventInput) {
  try {
    return await eventRepository.update(id, input);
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
