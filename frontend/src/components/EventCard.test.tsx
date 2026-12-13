import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent } from '../test/fixtures';
import { EventCard } from './EventCard';

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
    expect(screen.getByText(/1,500/)).toBeInTheDocument();
    expect(screen.getByText(/Jan 2099/)).toBeInTheDocument();
    expect(screen.getByText('50 seats left')).toBeInTheDocument();
  });

  it('shows Free for a zero price and a singular seat label', () => {
    render(<EventCard event={makeEvent({ price: 0, seatsAvailable: 1 })} onBook={vi.fn()} />);

    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(screen.getByText('1 seat left')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is clicked', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book tickets/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables the button when the event is sold out', async () => {
    const onBook = vi.fn();
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={onBook} />);

    const button = screen.getByRole('button', { name: /sold out/i });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(onBook).not.toHaveBeenCalled();
  });

  it('disables the button when the event has already started', async () => {
    const onBook = vi.fn();
    render(<EventCard event={makeEvent({ dateTime: '2000-01-01T00:00:00.000Z' })} onBook={onBook} />);

    const button = screen.getByRole('button', { name: /already started/i });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(onBook).not.toHaveBeenCalled();
  });
});