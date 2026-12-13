import { NextFunction, Request, Response } from 'express';
import * as eventService from '../services/event.service';
import { AppError } from '../errors/AppError';
import { parseOrThrow } from '../middleware/validate';
import { searchEventsSchema } from '../validation/search.schemas';

export async function createEvent(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await eventService.createEvent(req.body));
  } catch (err) {
    next(err);
  }
}

export async function listEvents(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await eventService.listUpcomingEvents());
  } catch (err) {
    next(err);
  }
}

function parseId(raw: unknown): number {
  const id = typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'Invalid event id');
  return id;
}

export async function updateEvent(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await eventService.updateEvent(parseId(req.params.id), req.body));
  } catch (err) {
    next(err);
  }
}

export async function deleteEvent(req: Request, res: Response, next: NextFunction) {
  try {
    await eventService.deleteEvent(parseId(req.params.id));
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function searchEvents(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = parseOrThrow(searchEventsSchema, req.query);
    res.json(await eventService.searchEvents(filters));
  } catch (err) {
    next(err);
  }
}

export async function addSeats(req: Request, res: Response, next: NextFunction) {
  try {
    const event = await eventService.addSeats(
      parseId(req.params.id),
      req.body.seats,
    );
    res.json(event);
  } catch (err) {
    next(err);
  }
}
