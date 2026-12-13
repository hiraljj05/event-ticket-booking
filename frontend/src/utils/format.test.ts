import { describe, expect, it } from 'vitest';
import { formatDateTime, formatPrice, formatSeatsLeft, hasStarted } from './format';
import { totalPrice } from './format';
import { fromDateTimeLocal, toDateTimeLocal } from './format';

describe('formatPrice', () => {
  it('shows Free for a zero price', () => {
    expect(formatPrice(0)).toBe('Free');
  });

  it('formats whole and fractional amounts', () => {
    expect(formatPrice(1500)).toMatch(/1,500/);
    expect(formatPrice(19.99)).toMatch(/19\.99/);
  });
});

describe('formatDateTime', () => {
  it('formats an ISO date-time for display', () => {
    expect(formatDateTime('2027-01-15T12:00:00Z')).toMatch(/Jan 2027/);
  });
});
describe('date-time input helpers', () => {
  it('converts an ISO string to the local value a datetime-local input expects', () => {
    const iso = new Date(2027, 0, 15, 18, 30).toISOString();

    expect(toDateTimeLocal(iso)).toBe('2027-01-15T18:30');
  });

  it('converts a datetime-local value back to an ISO string', () => {
    expect(fromDateTimeLocal('2027-01-15T18:30')).toBe(new Date(2027, 0, 15, 18, 30).toISOString());
  });
});

describe('hasStarted', () => {
  it('is true for a past date-time and false for a future one', () => {
    expect(hasStarted('2000-01-01T00:00:00Z')).toBe(true);
    expect(hasStarted('2099-01-01T00:00:00Z')).toBe(false);
  });
});

describe('formatSeatsLeft', () => {
  it('describes the number of seats remaining', () => {
    expect(formatSeatsLeft(0)).toBe('Sold out');
    expect(formatSeatsLeft(1)).toBe('1 seat left');
    expect(formatSeatsLeft(50)).toBe('50 seats left');
  });
});
describe('totalPrice', () => {
  it('multiplies price by tickets and rounds to 2 decimals', () => {
    expect(totalPrice(1500, 2)).toBe(3000);
    expect(totalPrice(19.99, 3)).toBe(59.97);
  });
});