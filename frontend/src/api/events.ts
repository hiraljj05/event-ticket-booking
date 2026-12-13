import { apiRequest } from './client';
import type { EventItem } from './types';

/** Search filters as typed into the form; blank values are ignored. */
export type EventFilters = {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
};

const hasFilters = (filters: EventFilters) =>
  Object.values(filters).some((value) => value !== undefined && value !== '');

export function fetchEvents(filters: EventFilters = {}) {
  return hasFilters(filters)
    ? apiRequest<EventItem[]>('/api/events/search', { query: filters })
    : apiRequest<EventItem[]>('/api/events');
}
export type NewEvent = {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string; // ISO 8601
  price: number;
  seatsAvailable: number;
};

/** What an edit may change. Seats are excluded: use addSeats. */
export type EventChanges = Omit<NewEvent, 'seatsAvailable'>;

export const createEvent = (input: NewEvent) =>
  apiRequest<EventItem>('/api/events', { method: 'POST', body: input });

export const updateEvent = (id: number, changes: EventChanges) =>
  apiRequest<EventItem>(`/api/events/${id}`, { method: 'PUT', body: changes });

export const deleteEvent = (id: number) => apiRequest<void>(`/api/events/${id}`, { method: 'DELETE' });

export const addSeats = (id: number, seats: number) =>
  apiRequest<EventItem>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } });
