import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { TextField } from './TextField';

interface AddSeatsFormProps {
  event: EventItem;
  onSubmit: (seats: number) => Promise<void>;
  onCancel: () => void;
}

export function AddSeatsForm({ event, onSubmit, onCancel }: AddSeatsFormProps) {
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const seats = Number(value);
    if (value === '' || !Number.isInteger(seats) || seats < 1) {
      setFieldError('Enter a whole number of at least 1');
      return;
    }

    setFieldError(undefined);
    setSubmitting(true);
    setServerError(null);
    try {
      await onSubmit(seats);
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p className="text-sm text-slate-600">
        {event.name} currently has {event.seatsAvailable} seats available.
      </p>
      {serverError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </div>
      )}
      <div className="max-w-xs">
        <TextField
          label="Seats to add"
          type="number"
          min="1"
          step="1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={fieldError}
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Adding…' : 'Add seats'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}