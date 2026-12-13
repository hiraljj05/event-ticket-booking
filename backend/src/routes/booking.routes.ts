import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller';
import { authenticate } from '../middleware/authenticate';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', bookingController.listMyBookings);
bookingRouter.post('/:id/cancel', bookingController.cancelBooking);
