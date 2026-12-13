import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { fetchEvents, type EventFilters } from '../api/events';
import type { EventItem } from '../api/types';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { Link } from 'react-router-dom';
import type { Booking } from '../api/types';
import { BookDialog } from '../components/BookDialog';

type Status = 'loading' | 'ready' | 'error';

export function EventsPage() {
  const [filters, setFilters] = useState<EventFilters>({});
  const [reloads, setReloads] = useState(0);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    // If the filters change before this request finishes, its result is discarded.
    let ignore = false;

    fetchEvents(filters)
      .then((result) => {
        if (ignore) return;
        setEvents(result);
        setStatus('ready');
      })
      .catch((err) => {
        if (ignore) return;
        setError(err instanceof ApiError ? err.message : 'Could not load events.');
        setStatus('error');
      });

    return () => {
      ignore = true;
    };
  }, [filters, reloads]);

  function handleSearch(next: EventFilters) {
    setStatus('loading');
    setFilters(next);
  }

  function handleRetry() {
    setStatus('loading');
    setReloads((count) => count + 1);
  }
  function handleBook(event: EventItem) {
  setNotice(null);
  setBookingEvent(event);
}

function handleBooked(booking: Booking) {
  const count = booking.tickets;
  setNotice(`Booked ${count} ${count === 1 ? 'ticket' : 'tickets'} for ${bookingEvent?.name}.`);
  setBookingEvent(null);
  setReloads((n) => n + 1); // refresh in the background so seat counts update without a loading flash
}

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Upcoming events</h1>
      <p className="mt-1 text-sm text-slate-500">Find something to go to, then grab your seats.</p>
      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
            {notice}{' '}
            <Link to="/bookings" className="font-semibold underline">
            View my bookings
            </Link>
        </p>
        )}

      <div className="mt-6">
        <SearchFilters onSearch={handleSearch} />
      </div>

      <div className="mt-6">
        {status === 'loading' && (
          <p role="status" className="py-12 text-center text-slate-500">
            Loading events…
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

        {status === 'ready' && events.length === 0 && (
          <p className="py-12 text-center text-slate-500">No events found. Try adjusting your search.</p>
        )}

        {status === 'ready' && events.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <li key={event.id}>
                {/* The booking dialog is connected in the next step. */}
                <EventCard event={event} onBook={handleBook} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {bookingEvent && (
        <BookDialog
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}