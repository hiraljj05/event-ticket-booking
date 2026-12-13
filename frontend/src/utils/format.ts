const LOCALE = 'en-IN';
const CURRENCY = 'INR';

export function formatPrice(amount: number): string {
  if (amount === 0) return 'Free';
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
const pad = (n: number) => String(n).padStart(2, '0');

/** ISO string -> value for <input type="datetime-local"> in the user's local time. */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** datetime-local value (local time) -> ISO string for the API. */
export const fromDateTimeLocal = (value: string): string => new Date(value).toISOString();

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

/** True once the event's start time has passed. */
export function hasStarted(iso: string, now: number = Date.now()): boolean {
  return new Date(iso).getTime() <= now;
}

export function formatSeatsLeft(seats: number): string {
  if (seats === 0) return 'Sold out';
  return `${seats} ${seats === 1 ? 'seat' : 'seats'} left`;
}
/** Price for several tickets, rounded to 2 decimals (same rule as the backend). */
export const totalPrice = (unitPrice: number, tickets: number) =>
  Math.round(unitPrice * tickets * 100) / 100;
