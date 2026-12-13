import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { ApiError } from '../api/client';
import { makeBooking } from '../test/fixtures';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/bookings');

const upcoming = makeBooking({ id: 1, tickets: 2, totalPrice: 3000 });
const cancelled = makeBooking({
  id: 2,
  tickets: 1,
  totalPrice: 1500,
  status: 'cancelled',
  canCancel: false,
  cancelledAt: '2026-12-11T10:00:00.000Z',
  event: { ...makeBooking().event, id: 2, name: 'Jazz Evening' },
});
const alreadyStarted = makeBooking({
  id: 3,
  canCancel: false,
  event: { ...makeBooking().event, id: 3, name: 'Old Show', dateTime: '2000-01-01T00:00:00.000Z' },
});

beforeEach(() => {
  vi.resetAllMocks();
});

function renderPage() {
  render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

describe('MyBookingsPage', () => {
  it('shows a loading message and then the bookings with their details', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([upcoming, cancelled]);

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent(/loading your bookings/i);
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Jazz Evening')).toBeInTheDocument();
    expect(screen.getByText('2 tickets')).toBeInTheDocument();
    expect(screen.getByText('1 ticket')).toBeInTheDocument();
    expect(screen.getByText(/3,000/)).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('invites the user to browse events when they have no bookings', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/haven't booked anything yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });

  it('shows a Cancel button only on bookings that can still be cancelled', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([upcoming, cancelled, alreadyStarted]);

    renderPage();
    await screen.findByText('Rock Night');

    expect(screen.getAllByRole('button', { name: /^cancel booking$/i })).toHaveLength(1);
  });

  it('shows the error and lets the user try again', async () => {
    vi.mocked(fetchMyBookings)
      .mockRejectedValueOnce(new ApiError(500, 'Server exploded'))
      .mockResolvedValueOnce([upcoming]);
    const user = renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
  });

  it('asks for confirmation, then cancels and refreshes the list', async () => {
    vi.mocked(fetchMyBookings)
      .mockResolvedValueOnce([upcoming])
      .mockResolvedValueOnce([{ ...upcoming, status: 'cancelled', canCancel: false }]);
    vi.mocked(cancelBooking).mockResolvedValue({ ...upcoming, status: 'cancelled', cancelledAt: '2026-12-13T09:00:00.000Z' });
    const user = renderPage();
    await screen.findByText('Rock Night');

    await user.click(screen.getByRole('button', { name: /^cancel booking$/i }));
    expect(screen.getByText(/cancel this booking\?/i)).toBeInTheDocument();
    expect(cancelBooking).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

    expect(cancelBooking).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.getByText(/booking for rock night cancelled/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('keeps the booking when the user changes their mind', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([upcoming]);
    const user = renderPage();
    await screen.findByText('Rock Night');
    await user.click(screen.getByRole('button', { name: /^cancel booking$/i }));

    await user.click(screen.getByRole('button', { name: /keep booking/i }));

    expect(cancelBooking).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /^cancel booking$/i })).toBeInTheDocument();
  });

  it("shows the server's error when cancelling fails", async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([upcoming]);
    vi.mocked(cancelBooking).mockRejectedValue(new ApiError(409, 'Event has already started'));
    const user = renderPage();
    await screen.findByText('Rock Night');
    await user.click(screen.getByRole('button', { name: /^cancel booking$/i }));

    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event has already started');
    expect(screen.getByRole('button', { name: /yes, cancel booking/i })).toBeEnabled();
  });
});