import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchEvents } from '../api/events';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { makeEvent, makeBooking } from '../test/fixtures';
import { EventsPage } from './EventsPage';
import { MemoryRouter } from 'react-router-dom';
import { bookTickets } from '../api/bookings';

vi.mock('../api/bookings');
vi.mock('../api/events');

const rock = makeEvent({ id: 1, code: 'ROCK-1', name: 'Rock Night' });
const jazz = makeEvent({ id: 2, code: 'JAZZ-1', name: 'Jazz Evening', venue: 'Blue Hall' });

beforeEach(() => {
  vi.resetAllMocks();
});

function renderPage() {
  render(
    <MemoryRouter>
      <EventsPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

const searchFor = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.type(screen.getByLabelText(/^name$/i), name);
  await user.click(screen.getByRole('button', { name: /^search$/i }));
};

describe('EventsPage', () => {
  it('shows a loading message and then the upcoming events', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([rock, jazz]);

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent(/loading events/i);
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Jazz Evening')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(fetchEvents).toHaveBeenCalledWith({});
  });

  it('shows a friendly message when there are no events', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('shows the error and lets the user try again', async () => {
    vi.mocked(fetchEvents)
      .mockRejectedValueOnce(new ApiError(500, 'Server exploded'))
      .mockResolvedValueOnce([rock]);
    const user = renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');

    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('searches with the entered filters', async () => {
    vi.mocked(fetchEvents).mockResolvedValueOnce([rock, jazz]).mockResolvedValueOnce([jazz]);
    const user = renderPage();
    await screen.findByText('Rock Night');

    await searchFor(user, 'jazz');

    await waitFor(() => expect(screen.queryByText('Rock Night')).not.toBeInTheDocument());
    expect(fetchEvents).toHaveBeenLastCalledWith({ name: 'jazz' });
    expect(screen.getByText('Jazz Evening')).toBeInTheDocument();
  });

  it('shows everything again after Clear', async () => {
    vi.mocked(fetchEvents)
      .mockResolvedValueOnce([rock, jazz])
      .mockResolvedValueOnce([jazz])
      .mockResolvedValueOnce([rock, jazz]);
    const user = renderPage();
    await screen.findByText('Rock Night');
    await searchFor(user, 'jazz');
    await waitFor(() => expect(screen.queryByText('Rock Night')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /^clear$/i }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(fetchEvents).toHaveBeenLastCalledWith({});
  });

  it('ignores a slow earlier response that arrives after a newer search', async () => {
    let resolveFirst!: (events: EventItem[]) => void;
    vi.mocked(fetchEvents)
      .mockImplementationOnce(() => new Promise<EventItem[]>((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce([rock]);
    const user = renderPage();

    await searchFor(user, 'rock');
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();

    await act(async () => resolveFirst([jazz]));

    expect(screen.queryByText('Jazz Evening')).not.toBeInTheDocument();
  });
});
describe('booking from the events page', () => {
  const bookButton = () => screen.getAllByRole('button', { name: /book tickets/i })[0];

  it('opens the booking dialog for the chosen event', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([rock, jazz]);
    const user = renderPage();
    await screen.findByText('Rock Night');

    await user.click(bookButton());

    expect(screen.getByRole('dialog', { name: /rock night/i })).toBeInTheDocument();
  });

  it('closes the dialog without booking or reloading when cancelled', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([rock, jazz]);
    const user = renderPage();
    await screen.findByText('Rock Night');
    await user.click(bookButton());

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bookTickets).not.toHaveBeenCalled();
    expect(fetchEvents).toHaveBeenCalledTimes(1);
  });

  it('confirms the booking, closes the dialog and refreshes the seat counts', async () => {
    vi.mocked(fetchEvents)
      .mockResolvedValueOnce([rock, jazz])
      .mockResolvedValueOnce([{ ...rock, seatsAvailable: 48 }, jazz]);
    vi.mocked(bookTickets).mockResolvedValue(makeBooking({ tickets: 2 }));
    const user = renderPage();
    await screen.findByText('Rock Night');
    await user.click(bookButton());
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(bookTickets).toHaveBeenCalledWith(1, 2);
    expect(await screen.findByText(/booked 2 tickets for rock night/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view my bookings/i })).toHaveAttribute('href', '/bookings');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('48 seats left')).toBeInTheDocument();
  });
});