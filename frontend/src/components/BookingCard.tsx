import { useState } from 'react';
import { ApiError } from '../api/client';
import type { BookingWithEvent } from '../api/types';
import { formatDateTime, formatPrice } from '../utils/format';

interface BookingCardProps {
  booking: BookingWithEvent;
  /** Should reject with an error if the cancellation fails. */
  onCancel: (booking: BookingWithEvent) => Promise<void>;
}

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmCancel() {
    setBusy(true);
    setError(null);
    try {
      await onCancel(booking);
      setConfirming(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel the booking. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const isConfirmed = booking.status === 'confirmed';

  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{booking.event.name}</h2>
          <p className="text-sm text-slate-500">{booking.event.venue}</p>
          <p className="mt-1 text-sm text-slate-700">
            <time dateTime={booking.event.dateTime}>{formatDateTime(booking.event.dateTime)}</time>
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isConfirmed ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {isConfirmed ? 'Confirmed' : 'Cancelled'}
        </span>
      </div>

      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div>
          <dt className="text-slate-500">Tickets</dt>
          <dd className="font-medium text-slate-900">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Total paid</dt>
          <dd className="font-medium text-slate-900">{formatPrice(booking.totalPrice)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Booked on</dt>
          <dd className="font-medium text-slate-900">{formatDateTime(booking.bookedAt)}</dd>
        </div>
      </dl>

      {error && (
        <div role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {booking.canCancel && !confirming && (
        <button
          onClick={() => setConfirming(true)}
          className="mt-4 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Cancel booking
        </button>
      )}

      {booking.canCancel && confirming && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-700">Cancel this booking?</span>
          <button
            onClick={confirmCancel}
            disabled={busy}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
          >
            Yes, cancel booking
          </button>
          <button
            onClick={() => setConfirming(false)}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Keep booking
          </button>
        </div>
      )}
    </article>
  );
}