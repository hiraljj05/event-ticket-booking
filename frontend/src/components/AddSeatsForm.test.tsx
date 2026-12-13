import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { makeEvent } from '../test/fixtures';
import { AddSeatsForm } from './AddSeatsForm';

const onSubmit = vi.fn();
const onCancel = vi.fn();

beforeEach(() => {
  onSubmit.mockReset();
  onCancel.mockReset();
});

function renderForm() {
  render(<AddSeatsForm event={makeEvent({ name: 'Rock Night', seatsAvailable: 50 })} onSubmit={onSubmit} onCancel={onCancel} />);
  return userEvent.setup();
}

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: /^add seats$/i }));

describe('AddSeatsForm', () => {
  it('shows the current seat count', () => {
    renderForm();

    expect(screen.getByText(/rock night currently has 50 seats available/i)).toBeInTheDocument();
  });

  it.each([['empty', ''], ['zero', '0'], ['negative', '-3'], ['fractional', '2.5']])(
    'rejects a seat count that is %s',
    async (_label, text) => {
      const user = renderForm();
      if (text) await user.type(screen.getByLabelText(/seats to add/i), text);

      await submit(user);

      expect(screen.getByText(/whole number of at least 1/i)).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it('submits the number of seats to add', async () => {
    onSubmit.mockResolvedValue(undefined);
    const user = renderForm();
    await user.type(screen.getByLabelText(/seats to add/i), '25');

    await submit(user);

    expect(onSubmit).toHaveBeenCalledWith(25);
  });

  it("shows the server's error", async () => {
    onSubmit.mockRejectedValue(new ApiError(404, 'Event not found'));
    const user = renderForm();
    await user.type(screen.getByLabelText(/seats to add/i), '5');

    await submit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Event not found');
  });

  it('disables the button while adding', async () => {
    onSubmit.mockReturnValue(new Promise(() => {}));
    const user = renderForm();
    await user.type(screen.getByLabelText(/seats to add/i), '5');

    await submit(user);

    expect(await screen.findByRole('button', { name: /adding…/i })).toBeDisabled();
  });

  it('calls onCancel from the Cancel button', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));

    expect(onCancel).toHaveBeenCalled();
  });
});