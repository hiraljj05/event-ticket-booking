import { useEffect, useId, useRef, useState } from 'react';
import { bookTickets } from '../api/bookings';
import { ApiError } from '../api/client';
import type { Booking, EventItem } from '../api/types';
import { formatDateTime, formatPrice, totalPrice } from '../utils/format';

interface BookDialogProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

export function BookDialog({ event, onClose, onBooked }: BookDialogProps) {
  const [value, setValue] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const inputId = useId();

  const max = event.seatsAvailable;
  const tickets = Number(value);
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= max;

  // Move focus into the dialog once, when it opens.
  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function changeValue(next: string) {
    setValue(next);
    setError(null);
  }

  async function handleConfirm() {
    if (!valid) return;
    setSubmitting(true);
    setError(null);
    try {
      onBooked(await bookTickets(event.id, tickets));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not complete the booking. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl outline-none"
      >
        <h2 id={titleId} className="text-lg font-semibold text-slate-900">
          Book tickets for {event.name}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {event.venue} · {formatDateTime(event.dateTime)}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {formatPrice(event.price)} per ticket · {max} {max === 1 ? 'seat' : 'seats'} left
        </p>

        <div className="mt-5">
          <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-slate-700">
            Number of tickets
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease tickets"
              disabled={submitting || !valid || tickets <= 1}
              onClick={() => changeValue(String(tickets - 1))}
              className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              −
            </button>
            <input
              id={inputId}
              type="number"
              min={1}
              max={max}
              step={1}
              inputMode="numeric"
              value={value}
              disabled={submitting}
              onChange={(e) => changeValue(e.target.value)}
              className="h-10 w-20 rounded-lg border border-slate-300 text-center text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              aria-label="Increase tickets"
              disabled={submitting || !valid || tickets >= max}
              onClick={() => changeValue(String(tickets + 1))}
              className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              +
            </button>
          </div>
          {!valid && <p className="mt-2 text-sm text-red-600">Enter a whole number between 1 and {max}.</p>}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-sm text-slate-500">Total</span>
          <output aria-label="Total price" className="text-xl font-bold text-slate-900">
            {valid ? formatPrice(totalPrice(event.price, tickets)) : '—'}
          </output>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!valid || submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}