import type { EventItem } from '../api/types';
import { formatDateTime, formatPrice, formatSeatsLeft, hasStarted } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const started = hasStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const label = started ? 'Already started' : soldOut ? 'Sold out' : 'Book tickets';

  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <span className="w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
        {event.category}
      </span>
      <h2 className="mt-3 text-lg font-semibold text-slate-900">{event.name}</h2>
      <p className="text-sm text-slate-500">{event.venue}</p>
      <p className="mt-2 text-sm text-slate-700">
        <time dateTime={event.dateTime}>{formatDateTime(event.dateTime)}</time>
      </p>

      <div className="mt-auto flex items-end justify-between pt-4">
        <span className="text-xl font-bold text-slate-900">{formatPrice(event.price)}</span>
        <span className={`text-sm ${event.seatsAvailable <= 10 ? 'text-amber-600' : 'text-slate-500'}`}>
          {formatSeatsLeft(event.seatsAvailable)}
        </span>
      </div>

      <button
        disabled={started || soldOut}
        onClick={() => onBook(event)}
        className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
      >
        {label}
      </button>
    </article>
  );
}