import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import {
  addSeats,
  createEvent,
  deleteEvent,
  fetchEvents,
  updateEvent,
  type EventChanges,
  type NewEvent,
} from '../api/events';
import type { EventItem } from '../api/types';
import { AddSeatsForm } from '../components/AddSeatsForm';
import { EventForm } from '../components/EventForm';
import { formatDateTime, formatPrice } from '../utils/format';

type Status = 'loading' | 'ready' | 'error';
type Panel =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

const actionClass =
  'rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100';

function DeleteEventPanel({
  event,
  onConfirm,
  onCancel,
}: {
  event: EventItem;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete the event.');
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-700">Delete {event.name}? This cannot be undone.</p>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="flex gap-2">
        <button
          onClick={confirm}
          disabled={busy}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
        >
          Yes, delete event
        </button>
        <button
          onClick={onCancel}
          disabled={busy}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Keep event
        </button>
      </div>
    </div>
  );
}

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const [reloads, setReloads] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetchEvents({})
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
  }, [reloads]);

  /** Closes the open panel, shows a message and refreshes the table in the background. */
  function finish(message: string) {
    setPanel(null);
    setNotice(message);
    setReloads((count) => count + 1);
  }

  async function handleCreate(values: NewEvent) {
    await createEvent(values);
    finish(`Event "${values.name}" created.`);
  }

  async function handleUpdate(event: EventItem, values: EventChanges) {
    await updateEvent(event.id, values);
    finish(`Event "${values.name}" updated.`);
  }

  async function handleAddSeats(event: EventItem, seats: number) {
    await addSeats(event.id, seats);
    finish(`Added ${seats} seats to ${event.name}.`);
  }

  async function handleDelete(event: EventItem) {
    await deleteEvent(event.id);
    finish(`Event "${event.name}" deleted.`);
  }

  function openPanel(next: Panel) {
    setNotice(null);
    setPanel(next);
  }

  const closePanel = () => setPanel(null);
  const panelKey = panel ? (panel.kind === 'create' ? 'create' : `${panel.kind}-${panel.event.id}`) : '';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage events</h1>
          <p className="mt-1 text-sm text-slate-500">Showing upcoming events.</p>
        </div>
        <button
          onClick={() => openPanel({ kind: 'create' })}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Add event
        </button>
      </div>

      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}
        </p>
      )}

      {panel && (
        <section key={panelKey} className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          {panel.kind === 'create' && (
            <>
              <h2 className="mb-4 text-lg font-semibold text-slate-900">Add event</h2>
              <EventForm mode="create" onSubmit={handleCreate} onCancel={closePanel} />
            </>
          )}
          {panel.kind === 'edit' && (
            <>
              <h2 className="mb-4 text-lg font-semibold text-slate-900">Edit {panel.event.name}</h2>
              <EventForm
                mode="edit"
                event={panel.event}
                onSubmit={(values) => handleUpdate(panel.event, values)}
                onCancel={closePanel}
              />
            </>
          )}
          {panel.kind === 'seats' && (
            <>
              <h2 className="mb-4 text-lg font-semibold text-slate-900">Add seats</h2>
              <AddSeatsForm
                event={panel.event}
                onSubmit={(seats) => handleAddSeats(panel.event, seats)}
                onCancel={closePanel}
              />
            </>
          )}
          {panel.kind === 'delete' && (
            <DeleteEventPanel
              event={panel.event}
              onConfirm={() => handleDelete(panel.event)}
              onCancel={closePanel}
            />
          )}
        </section>
      )}

      <div className="mt-6">
        {status === 'loading' && (
          <p role="status" className="py-12 text-center text-slate-500">
            Loading events…
          </p>
        )}

        {status === 'error' && (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button
              onClick={() => {
                setStatus('loading');
                setReloads((count) => count + 1);
              }}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && events.length === 0 && (
          <p className="py-12 text-center text-slate-500">No upcoming events. Add one to get started.</p>
        )}

        {status === 'ready' && events.length > 0 && (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {['Code', 'Name', 'Venue', 'Date and time', 'Price', 'Seats', 'Actions'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event.id}>
                    <td className="px-4 py-3 font-mono text-xs">{event.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{event.name}</td>
                    <td className="px-4 py-3">{event.venue}</td>
                    <td className="px-4 py-3">{formatDateTime(event.dateTime)}</td>
                    <td className="px-4 py-3">{formatPrice(event.price)}</td>
                    <td className="px-4 py-3">{event.seatsAvailable}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          aria-label={`Edit ${event.name}`}
                          onClick={() => openPanel({ kind: 'edit', event })}
                          className={actionClass}
                        >
                          Edit
                        </button>
                        <button
                          aria-label={`Add seats to ${event.name}`}
                          onClick={() => openPanel({ kind: 'seats', event })}
                          className={actionClass}
                        >
                          Add seats
                        </button>
                        <button
                          aria-label={`Delete ${event.name}`}
                          onClick={() => openPanel({ kind: 'delete', event })}
                          className={`${actionClass} border-red-300 text-red-700 hover:bg-red-50`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}