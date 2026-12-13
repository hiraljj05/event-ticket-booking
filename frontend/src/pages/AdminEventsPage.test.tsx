import { fireEvent, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { addSeats, createEvent, deleteEvent, fetchEvents, updateEvent } from '../api/events';
import { makeEvent } from '../test/fixtures';
import { AdminEventsPage } from './AdminEventsPage';

vi.mock('../api/events');

const rock = makeEvent({ id: 1, code: 'ROCK-1', name: 'Rock Night', price: 1500, seatsAvailable: 50 });
const jazz = makeEvent({ id: 2, code: 'JAZZ-1', name: 'Jazz Evening', venue: 'Blue Hall' });

beforeEach(() => {
  vi.resetAllMocks();
});

async function renderPage() {
  const user = userEvent.setup();
  render(<AdminEventsPage />);
  await screen.findByText('Rock Night');
  return user;
}

async function fillCreateForm(user: UserEvent) {
  await user.type(screen.getByLabelText(/event code/i), 'JAZZ-1');
  await user.type(screen.getByLabelText(/^name$/i), 'Jazz Evening');
  await user.type(screen.getByLabelText(/^venue$/i), 'Blue Hall');
  await user.type(screen.getByLabelText(/category/i), 'concert');
  fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: '2099-03-01T19:00' } });
  await user.type(screen.getByLabelText(/^price$/i), '800');
  await user.type(screen.getByLabelText(/seats available/i), '60');
}

describe('AdminEventsPage', () => {
  it('lists upcoming events in a table with their actions', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([rock, jazz]);

    await renderPage();

    expect(screen.getByRole('heading', { name: /manage events/i })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'ROCK-1' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Jazz Evening' })).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: '50' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Edit Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add seats to Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Rock Night' })).toBeInTheDocument();
  });

  it('shows a helpful message when there are no events', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([]);

    render(<AdminEventsPage />);

    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
  });

  it('shows a load error and lets the admin try again', async () => {
    vi.mocked(fetchEvents)
      .mockRejectedValueOnce(new ApiError(500, 'Server exploded'))
      .mockResolvedValueOnce([rock]);
    const user = userEvent.setup();
    render(<AdminEventsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
  });

  it('creates an event, closes the form and refreshes the table', async () => {
    vi.mocked(fetchEvents).mockResolvedValueOnce([rock]).mockResolvedValueOnce([rock, jazz]);
    vi.mocked(createEvent).mockResolvedValue(jazz);
    const user = await renderPage();

    await user.click(screen.getByRole('button', { name: /add event/i }));
    await fillCreateForm(user);
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(createEvent).toHaveBeenCalledWith({
      code: 'JAZZ-1',
      name: 'Jazz Evening',
      venue: 'Blue Hall',
      category: 'concert',
      dateTime: new Date('2099-03-01T19:00').toISOString(),
      price: 800,
      seatsAvailable: 60,
    });
    expect(await screen.findByRole('cell', { name: 'Jazz Evening' })).toBeInTheDocument();
    expect(screen.getByText(/event "jazz evening" created/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create event/i })).not.toBeInTheDocument();
  });

  it('keeps the form open and shows the error for a duplicate event code', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([rock]);
    vi.mocked(createEvent).mockRejectedValue(new ApiError(409, 'Event code already exists'));
    const user = await renderPage();

    await user.click(screen.getByRole('button', { name: /add event/i }));
    await fillCreateForm(user);
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists');
    expect(screen.getByRole('button', { name: /create event/i })).toBeInTheDocument();
  });

  it('edits an event with its current values prefilled', async () => {
    vi.mocked(fetchEvents)
      .mockResolvedValueOnce([rock])
      .mockResolvedValueOnce([{ ...rock, name: 'Rock Night Live' }]);
    vi.mocked(updateEvent).mockResolvedValue({ ...rock, name: 'Rock Night Live' });
    const user = await renderPage();

    await user.click(screen.getByRole('button', { name: 'Edit Rock Night' }));
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('Rock Night');
    await user.clear(screen.getByLabelText(/^name$/i));
    await user.type(screen.getByLabelText(/^name$/i), 'Rock Night Live');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(updateEvent).toHaveBeenCalledWith(1, {
      code: 'ROCK-1',
      name: 'Rock Night Live',
      venue: rock.venue,
      category: rock.category,
      dateTime: rock.dateTime,
      price: 1500,
    });
    expect(await screen.findByRole('cell', { name: 'Rock Night Live' })).toBeInTheDocument();
    expect(screen.getByText(/event "rock night live" updated/i)).toBeInTheDocument();
  });

  it('adds seats and shows the new count', async () => {
    vi.mocked(fetchEvents)
      .mockResolvedValueOnce([rock])
      .mockResolvedValueOnce([{ ...rock, seatsAvailable: 75 }]);
    vi.mocked(addSeats).mockResolvedValue({ ...rock, seatsAvailable: 75 });
    const user = await renderPage();

    await user.click(screen.getByRole('button', { name: 'Add seats to Rock Night' }));
    await user.type(screen.getByLabelText(/seats to add/i), '25');
    await user.click(screen.getByRole('button', { name: /^add seats$/i }));

    expect(addSeats).toHaveBeenCalledWith(1, 25);
    expect(await screen.findByRole('cell', { name: '75' })).toBeInTheDocument();
    expect(screen.getByText(/added 25 seats to rock night/i)).toBeInTheDocument();
  });

  it('asks for confirmation before deleting, then deletes and refreshes', async () => {
    vi.mocked(fetchEvents).mockResolvedValueOnce([rock]).mockResolvedValueOnce([]);
    vi.mocked(deleteEvent).mockResolvedValue(undefined);
    const user = await renderPage();

    await user.click(screen.getByRole('button', { name: 'Delete Rock Night' }));
    expect(screen.getByText(/delete rock night\?/i)).toBeInTheDocument();
    expect(deleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /yes, delete event/i }));

    expect(deleteEvent).toHaveBeenCalledWith(1);
    expect(await screen.findByText(/event "rock night" deleted/i)).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'ROCK-1' })).not.toBeInTheDocument();
  });

  it('does not delete when the admin keeps the event', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([rock]);
    const user = await renderPage();
    await user.click(screen.getByRole('button', { name: 'Delete Rock Night' }));

    await user.click(screen.getByRole('button', { name: /keep event/i }));

    expect(deleteEvent).not.toHaveBeenCalled();
    expect(screen.queryByText(/delete rock night\?/i)).not.toBeInTheDocument();
  });

  it('shows why an event with bookings cannot be deleted', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([rock]);
    vi.mocked(deleteEvent).mockRejectedValue(new ApiError(409, 'Event has bookings and cannot be deleted'));
    const user = await renderPage();
    await user.click(screen.getByRole('button', { name: 'Delete Rock Night' }));

    await user.click(screen.getByRole('button', { name: /yes, delete event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event has bookings and cannot be deleted');
    expect(screen.getByRole('cell', { name: 'ROCK-1' })).toBeInTheDocument();
  });
});