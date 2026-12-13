import { NextFunction, Response } from 'express';
import { AuthRequest } from '../middleware/authenticate';
import * as bookingService from '../services/booking.service';
import { parseId } from '../utils/parseId';

export async function bookTickets(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const booking = await bookingService.bookTickets(
  req.user!.id,
  parseId(String(req.params.id)),
  req.body.tickets,
);
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
}
export async function listMyBookings(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    res.json(await bookingService.listUserBookings(req.user!.id));
  } catch (err) {
    next(err);
  }
}
export async function cancelBooking(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    res.json(await bookingService.cancelBooking(req.user!.id, parseId(String(req.params.id))));
  } catch (err) {
    next(err);
  }
}