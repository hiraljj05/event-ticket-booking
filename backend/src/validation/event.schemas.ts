import { z } from 'zod';

const text = (label: string) => z.string().trim().min(1, `${label} is required`);

export const createEventSchema = z.object({
  code: text('Event code').transform((c) => c.toUpperCase()),
  name: text('Name'),
  venue: text('Venue'),
  category: text('Category').transform((c) => c.toLowerCase()),
  dateTime: z
    .string()
    .datetime({ offset: true, message: 'Must be an ISO 8601 date-time, e.g. 2027-01-15T18:30:00Z' })
    .transform((value) => new Date(value)),
  price: z.number().min(0, 'Price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, {
    message: 'At least one field is required',
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z.number().int('Must be a whole number').min(1, 'Must be at least 1'),
});
