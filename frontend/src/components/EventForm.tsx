import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventChanges, NewEvent } from '../api/events';
import type { EventItem } from '../api/types';
import { CATEGORIES } from '../constants';
import { fromDateTimeLocal, toDateTimeLocal } from '../utils/format';
import { TextField } from './TextField';

type EventFormProps =
  | { mode: 'create'; onSubmit: (values: NewEvent) => Promise<void>; onCancel: () => void }
  | { mode: 'edit'; event: EventItem; onSubmit: (values: EventChanges) => Promise<void>; onCancel: () => void };

interface Fields {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: string;
  seats: string;
}
type Errors = Partial<Record<keyof Fields, string>>;

const EMPTY: Fields = { code: '', name: '', venue: '', category: '', dateTime: '', price: '', seats: '' };

function validate(fields: Fields, needsSeats: boolean): Errors {
  const errors: Errors = {};
  if (!fields.code.trim()) errors.code = 'Event code is required';
  if (!fields.name.trim()) errors.name = 'Name is required';
  if (!fields.venue.trim()) errors.venue = 'Venue is required';
  if (!fields.category.trim()) errors.category = 'Category is required';
  if (!fields.dateTime) errors.dateTime = 'Date and time is required';

  if (fields.price === '') errors.price = 'Price is required';
  else if (Number(fields.price) < 0) errors.price = 'Price cannot be negative';

  if (needsSeats) {
    const seats = Number(fields.seats);
    if (fields.seats === '') errors.seats = 'Seats available is required';
    else if (!Number.isInteger(seats) || seats < 0) errors.seats = 'Seats must be a whole number, 0 or more';
  }
  return errors;
}

export function EventForm(props: EventFormProps) {
  const creating = props.mode === 'create';
  const [fields, setFields] = useState<Fields>(() =>
    props.mode === 'edit'
      ? {
          code: props.event.code,
          name: props.event.name,
          venue: props.event.venue,
          category: props.event.category,
          dateTime: toDateTimeLocal(props.event.dateTime),
          price: String(props.event.price),
          seats: '',
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const bind = (field: keyof Fields) => ({
    value: fields[field],
    error: errors[field],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      setFields((current) => ({ ...current, [field]: event.target.value })),
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate(fields, creating);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const changes: EventChanges = {
      code: fields.code.trim(),
      name: fields.name.trim(),
      venue: fields.venue.trim(),
      category: fields.category.trim(),
      dateTime: fromDateTimeLocal(fields.dateTime),
      price: Number(fields.price),
    };

    setSubmitting(true);
    setServerError(null);
    try {
      if (props.mode === 'create') {
        await props.onSubmit({ ...changes, seatsAvailable: Number(fields.seats) });
      } else {
        await props.onSubmit(changes);
      }
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Event code" placeholder="e.g. ROCK-2027" {...bind('code')} />
        <TextField label="Name" {...bind('name')} />
        <TextField label="Venue" {...bind('venue')} />
        <TextField label="Category" list="admin-category-options" {...bind('category')} />
        <TextField label="Date and time" type="datetime-local" {...bind('dateTime')} />
        <TextField label="Price" type="number" min="0" step="0.01" {...bind('price')} />
        {creating && <TextField label="Seats available" type="number" min="0" step="1" {...bind('seats')} />}
      </div>
      <datalist id="admin-category-options">
        {CATEGORIES.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      {!creating && (
        <p className="text-sm text-slate-500">To change the number of seats, use “Add seats” on the events table.</p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving…' : creating ? 'Create event' : 'Save changes'}
        </button>
        <button
          type="button"
          onClick={props.onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}