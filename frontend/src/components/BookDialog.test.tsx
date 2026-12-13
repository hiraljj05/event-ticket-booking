import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookTickets } from '../api/bookings';
import { ApiError } from '../api/client';
import { makeBooking, makeEvent } from '../test/fixtures';
import { BookDialog } from './BookDialog';

vi.mock('../api/bookings');

const event = makeEvent({ id: 7, price: 1500, seatsAvailable: 5 });
const onClose = vi.fn();
const onBooked = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
});

function renderDialog() {
  render(<BookDialog event={event} onClose={onClose} onBooked={onBooked} />);
  return userEvent.setup();
}

const ticketsInput = () => screen.getByLabelText(/number of tickets/i);
const total = () => screen.getByLabelText(/total price/i);
const increase = () => screen.getByRole('button', { name: /increase tickets/i });
const decrease = () => screen.getByRole('button', { name: /decrease tickets/i });
const confirm = () => screen.getByRole('button', { name: /confirm booking|booking…/i });

async function enter(user: UserEvent, text: string) {
  await user.clear(ticketsInput());
  if (text) await user.type(ticketsInput(), text);
}

describe('BookDialog', () => {
  it('shows the event and starts with one ticket', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: /rock night/i })).toBeInTheDocument();
    expect(ticketsInput()).toHaveValue(1);
    expect(total()).toHaveTextContent(/1,500/);
  });

  it('updates the total as the count changes', async () => {
    const user = renderDialog();

    await user.click(increase());
    expect(ticketsInput()).toHaveValue(2);
    expect(total()).toHaveTextContent(/3,000/);

    await user.click(decrease());
    expect(ticketsInput()).toHaveValue(1);
  });

  it('cannot go below one ticket', () => {
    renderDialog();

    expect(decrease()).toBeDisabled();
  });

  it('cannot go above the seats available', async () => {
    const user = renderDialog();

    for (let i = 0; i < 4; i++) await user.click(increase());

    expect(ticketsInput()).toHaveValue(5);
    expect(increase()).toBeDisabled();
    expect(total()).toHaveTextContent(/7,500/);
  });

  it.each([
    ['zero', '0'],
    ['more than the seats available', '6'],
    ['fractional', '1.5'],
    ['empty', ''],
  ])('flags a ticket count that is %s and disables Confirm', async (_label, text) => {
    const user = renderDialog();

    await enter(user, text);

    expect(screen.getByText(/whole number between 1 and 5/i)).toBeInTheDocument();
    expect(confirm()).toBeDisabled();
  });

  it('books the chosen number of tickets and reports the booking', async () => {
    const booking = makeBooking({ tickets: 2 });
    vi.mocked(bookTickets).mockResolvedValue(booking);
    const user = renderDialog();
    await user.click(increase());

    await user.click(confirm());

    expect(bookTickets).toHaveBeenCalledWith(7, 2);
    expect(onBooked).toHaveBeenCalledWith(booking);
  });

  it("shows the server's error and lets the user try again", async () => {
    vi.mocked(bookTickets).mockRejectedValue(new ApiError(409, 'Only 1 seats available'));
    const user = renderDialog();

    await user.click(confirm());

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seats available');
    expect(onBooked).not.toHaveBeenCalled();
    expect(confirm()).toBeEnabled();
  });

  it('disables Confirm while the booking is in flight', async () => {
    let finish!: () => void;
    vi.mocked(bookTickets).mockReturnValue(
      new Promise((resolve) => (finish = () => resolve(makeBooking()))),
    );
    const user = renderDialog();

    await user.click(confirm());

    expect(await screen.findByRole('button', { name: /booking…/i })).toBeDisabled();

    finish();
    await vi.waitFor(() => expect(onBooked).toHaveBeenCalled());
  });

  it('closes from the Cancel button and from the Escape key', async () => {
    const user = renderDialog();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});