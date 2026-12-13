import { Router } from 'express';
import * as eventController from '../controllers/event.controller';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validate } from '../middleware/validate';
import {
  createEventSchema,
  updateEventSchema,
  addSeatsSchema,
} from '../validation/event.schemas';
import * as bookingController from '../controllers/booking.controller';
import { bookTicketsSchema } from '../validation/booking.schemas';



export const eventRouter = Router();

// Every event endpoint requires a logged-in user.
eventRouter.use(authenticate);

eventRouter.post('/', requireAdmin, validate(createEventSchema), eventController.createEvent);
eventRouter.get('/', eventController.listEvents);
eventRouter.get('/search', eventController.searchEvents);
eventRouter.put('/:id', requireAdmin, validate(updateEventSchema), eventController.updateEvent);
eventRouter.delete('/:id', requireAdmin, eventController.deleteEvent);
eventRouter.post(
  '/:id/add-seats',
  requireAdmin,
  validate(addSeatsSchema),
  eventController.addSeats,
);
eventRouter.post('/:id/book', validate(bookTicketsSchema), bookingController.bookTickets);
