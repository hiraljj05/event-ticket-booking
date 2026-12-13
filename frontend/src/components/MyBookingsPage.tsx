import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { ApiError } from '../api/client';
import type { BookingWithEvent } from '../api/types';
import { BookingCard } from '../components/BookingCard';

type Status = 'loading' | 'ready' | 'error';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const [reloads, setReloads] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetchMyBookings()
      .then((result) => {
        if (ignore) return;
        setBookings(result);
        setStatus('ready');
      })
      .catch((err) => {
        if (ignore) return;
        setError(err instanceof ApiError ? err.message : 'Could not load your bookings.');
        setStatus('error');
      });

    return () => {
      ignore = true;
    };
  }, [reloads]);

  function handleRetry() {
    setStatus('loading');
    setReloads((count) => count + 1);
  }

  async function handleCancel(booking: BookingWithEvent) {
    await cancelBooking(booking.id); // throws on failure; the card shows the message
    setNotice(`Booking for ${booking.event.name} cancelled. Your seats were released.`);
    setReloads((count) => count + 1);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">My bookings</h1>

      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}
        </p>
      )}

      <div className="mt-6">
        {status === 'loading' && (
          <p role="status" className="py-12 text-center text-slate-500">
            Loading your bookings…
          </p>
        )}

        {status === 'error' && (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button onClick={handleRetry} className="mt-2 font-semibold underline">
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && bookings.length === 0 && (
          <div className="py-12 text-center text-slate-500">
            <p>You haven't booked anything yet.</p>
            <Link to="/" className="mt-2 inline-block font-semibold text-indigo-600 hover:underline">
              Browse events
            </Link>
          </div>
        )}

        {status === 'ready' && bookings.length > 0 && (
          <ul className="space-y-4">
            {bookings.map((booking) => (
              <li key={booking.id}>
                <BookingCard booking={booking} onCancel={handleCancel} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}