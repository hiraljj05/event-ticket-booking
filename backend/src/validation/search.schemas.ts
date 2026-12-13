import { z } from 'zod';

/** Query-string inputs from forms are often blank; treat blank as "not provided". */
const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blankToUndefined, schema.optional());

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts YYYY-MM-DD or an ISO date-time. Date-only values cover the start or end of that UTC day. */
const dateParam = (edge: 'start' | 'end') =>
  z
    .string()
    .regex(DATE_FORMAT, 'Must be YYYY-MM-DD or an ISO date-time')
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Must be a real date')
    .transform((value) => {
      if (!DATE_ONLY.test(value)) return new Date(value);
      return new Date(`${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`);
    });

export const searchEventsSchema = z
  .object({
    name: optional(z.string().trim()),
    venue: optional(z.string().trim()),
    category: optional(z.string().trim().transform((c) => c.toLowerCase())),
    startDate: optional(dateParam('start')),
    endDate: optional(dateParam('end')),
    minPrice: optional(z.coerce.number().min(0, 'minPrice cannot be negative')),
    maxPrice: optional(z.coerce.number().min(0, 'maxPrice cannot be negative')),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((q) => !q.startDate || !q.endDate || q.startDate <= q.endDate, {
    message: 'startDate cannot be after endDate',
    path: ['startDate'],
  });