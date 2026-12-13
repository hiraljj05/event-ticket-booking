import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './client';
import { fetchEvents } from './events';
import { addSeats, createEvent, deleteEvent, updateEvent } from './events';

vi.mock('./client', () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  vi.mocked(apiRequest).mockReset();
});

describe('fetchEvents', () => {
  it('lists all upcoming events when there are no filters', async () => {
    await fetchEvents({});

    expect(apiRequest).toHaveBeenCalledWith('/api/events');
  });

  it('treats blank filters as no filters', async () => {
    await fetchEvents({ name: '', venue: undefined });

    expect(apiRequest).toHaveBeenCalledWith('/api/events');
  });

  it('uses the search endpoint when at least one filter is set', async () => {
    await fetchEvents({ name: 'rock', maxPrice: '500' });

    expect(apiRequest).toHaveBeenCalledWith('/api/events/search', {
      query: { name: 'rock', maxPrice: '500' },
    });
  });
});
describe('admin event API', () => {
  const fields = {
    code: 'ROCK-1', name: 'Rock Night', venue: 'City Arena', category: 'concert',
    dateTime: '2099-01-15T12:00:00.000Z', price: 1500,
  };

  it('createEvent posts the new event', async () => {
    await createEvent({ ...fields, seatsAvailable: 100 });

    expect(apiRequest).toHaveBeenCalledWith('/api/events', {
      method: 'POST',
      body: { ...fields, seatsAvailable: 100 },
    });
  });

  it('updateEvent puts the changes to the event', async () => {
    await updateEvent(4, fields);

    expect(apiRequest).toHaveBeenCalledWith('/api/events/4', { method: 'PUT', body: fields });
  });

  it('deleteEvent sends a DELETE', async () => {
    await deleteEvent(4);

    expect(apiRequest).toHaveBeenCalledWith('/api/events/4', { method: 'DELETE' });
  });

  it('addSeats posts the number of seats', async () => {
    await addSeats(4, 25);

    expect(apiRequest).toHaveBeenCalledWith('/api/events/4/add-seats', {
      method: 'POST',
      body: { seats: 25 },
    });
  });
});