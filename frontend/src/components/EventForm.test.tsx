import { fireEvent, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { makeEvent } from '../test/fixtures';
import { EventForm } from './EventForm';

const onSubmit = vi.fn();
const onCancel = vi.fn();

beforeEach(() => {
  onSubmit.mockReset();
  onCancel.mockReset();
});

function renderCreate() {
  render(<EventForm mode="create" onSubmit={onSubmit} onCancel={onCancel} />);
  return userEvent.setup();
}

function renderEdit(event = makeEvent()) {
  render(<EventForm mode="edit" event={event} onSubmit={onSubmit} onCancel={onCancel} />);
  return userEvent.setup();
}

async function fillCreateForm(user: UserEvent) {
  await user.type(screen.getByLabelText(/event code/i), ' ROCK-01 ');
  await user.type(screen.getByLabelText(/^name$/i), 'Rock Night');
  await user.type(screen.getByLabelText(/^venue$/i), 'City Arena');
  await user.type(screen.getByLabelText(/category/i), 'concert');
  fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: '2099-01-15T18:30' } });
  await user.type(screen.getByLabelText(/^price$/i), '1500');
  await user.type(screen.getByLabelText(/seats available/i), '100');
}

const submitCreate = (user: UserEvent) => user.click(screen.getByRole('button', { name: /create event/i }));

describe('EventForm (create)', () => {
  it('renders every field', () => {
    renderCreate();

    for (const label of [/event code/i, /^name$/i, /^venue$/i, /category/i, /date and time/i, /^price$/i, /seats available/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it('shows a message for every empty field and does not submit', async () => {
    const user = renderCreate();

    await submitCreate(user);

    for (const message of [
      /event code is required/i, /name is required/i, /venue is required/i, /category is required/i,
      /date and time is required/i, /price is required/i, /seats available is required/i,
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['a negative price', /^price$/i, '-5', /price cannot be negative/i],
    ['fractional seats', /seats available/i, '2.5', /seats must be a whole number/i],
    ['negative seats', /seats available/i, '-1', /seats must be a whole number/i],
  ])('rejects %s', async (_label, field, value, message) => {
    const user = renderCreate();
    await fillCreateForm(user);
    await user.clear(screen.getByLabelText(field));
    await user.type(screen.getByLabelText(field), value);

    await submitCreate(user);

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits clean, typed values', async () => {
    onSubmit.mockResolvedValue(undefined);
    const user = renderCreate();
    await fillCreateForm(user);

    await submitCreate(user);

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'ROCK-01',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      dateTime: new Date('2099-01-15T18:30').toISOString(),
      price: 1500,
      seatsAvailable: 100,
    });
  });

  it("shows the server's error, such as a duplicate code, and stays editable", async () => {
    onSubmit.mockRejectedValue(new ApiError(409, 'Event code already exists'));
    const user = renderCreate();
    await fillCreateForm(user);

    await submitCreate(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists');
    expect(screen.getByRole('button', { name: /create event/i })).toBeEnabled();
  });

  it('disables the button while saving', async () => {
    onSubmit.mockReturnValue(new Promise(() => {}));
    const user = renderCreate();
    await fillCreateForm(user);

    await submitCreate(user);

    expect(await screen.findByRole('button', { name: /saving…/i })).toBeDisabled();
  });

  it('calls onCancel from the Cancel button', async () => {
    const user = renderCreate();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));

    expect(onCancel).toHaveBeenCalled();
  });
});

describe('EventForm (edit)', () => {
  it('is prefilled and has no seats field', () => {
    renderEdit(makeEvent({ code: 'ROCK-1', name: 'Rock Night', price: 1500 }));

    expect(screen.getByLabelText(/event code/i)).toHaveValue('ROCK-1');
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('Rock Night');
    expect(screen.getByLabelText(/^price$/i)).toHaveValue(1500);
    expect(screen.queryByLabelText(/seats available/i)).not.toBeInTheDocument();
  });

  it('submits the changed fields without seats', async () => {
    onSubmit.mockResolvedValue(undefined);
    const event = makeEvent();
    const user = renderEdit(event);

    await user.clear(screen.getByLabelText(/^name$/i));
    await user.type(screen.getByLabelText(/^name$/i), 'Rock Night Live');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: event.code,
      name: 'Rock Night Live',
      venue: event.venue,
      category: event.category,
      dateTime: event.dateTime,
      price: event.price,
    });
  });
});