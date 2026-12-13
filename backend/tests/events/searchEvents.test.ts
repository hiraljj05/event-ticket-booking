import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, createUser } from '../helpers/auth';
import { createEventInDb, inDays } from '../helpers/events';
import { resetDatabase } from '../helpers/db';

const app = createApp();
let token: string;

beforeEach(async () => {
  await resetDatabase();

  const { token: userToken } = await createUser();
  token = userToken;

  await createEventInDb({
    code: 'ROCK',
    name: 'Rock Night',
    venue: 'North Arena',
    category: 'concert',
    dateTime: inDays(5),
    price: 500,
  });

  await createEventInDb({
    code: 'JAZZ',
    name: 'Jazz Evening',
    venue: 'City Hall',
    category: 'concert',
    dateTime: inDays(10),
    price: 1500,
  });

  await createEventInDb({
    code: 'CONF',
    name: 'Tech Conference',
    venue: 'Grand Arena',
    category: 'conference',
    dateTime: inDays(20),
    price: 2500,
  });

  await createEventInDb({
    code: 'FINAL',
    name: 'Final Show',
    venue: 'City Stadium',
    category: 'sports',
    dateTime: inDays(30),
    price: 0,
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

const search = (query: Record<string, string | number> = {}) =>
  request(app).get('/api/events/search').query(query).set('Authorization', bearer(token));

const codes = (res: { body: { code: string }[] }) => res.body.map((e) => e.code);

describe('GET /api/events/search', () => {
  it('rejects an unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/events/search');
    expect(res.status).toBe(401);
  });

  it('returns all upcoming events, soonest first, when no filters are given', async () => {
    const res = await search();

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['ROCK', 'JAZZ', 'CONF', 'FINAL']);
  });

  it('filters by name (partial, case-insensitive)', async () => {
    expect(codes(await search({ name: 'ROCK' }))).toEqual(['ROCK']);
    expect(codes(await search({ name: 'ing' }))).toEqual(['JAZZ']);
  });

  it('filters by venue (partial, case-insensitive)', async () => {
    expect(codes(await search({ venue: 'arena' }))).toEqual(['ROCK', 'CONF']);
  });

  it('filters by category (case-insensitive)', async () => {
    expect(codes(await search({ category: 'Concert' }))).toEqual(['ROCK', 'JAZZ']);
  });

  it('filters by date range', async () => {
    const res = await search({
      startDate: inDays(8).toISOString(),
      endDate: inDays(25).toISOString(),
    });

    expect(codes(res)).toEqual(['JAZZ', 'CONF']);
  });

  it('treats a date-only endDate as inclusive of that whole day', async () => {
    await createEventInDb({ code: 'DAY', dateTime: new Date('2099-06-15T20:00:00Z') });

    const res = await search({ startDate: '2099-06-15', endDate: '2099-06-15' });

    expect(codes(res)).toEqual(['DAY']);
  });

  it('filters by price range, inclusive at both ends', async () => {
    expect(codes(await search({ minPrice: 1000, maxPrice: 2000 }))).toEqual(['JAZZ']);
    expect(codes(await search({ minPrice: 1500, maxPrice: 3000 }))).toEqual(['JAZZ', 'CONF']);
  });

  it('can find free events with maxPrice=0', async () => {
    expect(codes(await search({ maxPrice: 0 }))).toEqual(['FINAL']);
  });

  it('combines filters with AND', async () => {
    expect(codes(await search({ category: 'concert', maxPrice: 1000 }))).toEqual(['ROCK']);
    expect(codes(await search({ name: 'rock', venue: 'blue' }))).toEqual([]);
  });

  it('never returns past events, even if the date range includes them', async () => {
    const res = await search({ startDate: inDays(-10).toISOString(), name: 'rock' });

    expect(codes(res)).toEqual(['ROCK']);
  });

  it('returns an empty list when nothing matches', async () => {
    const res = await search({ name: 'does-not-exist' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('ignores blank parameters', async () => {
    const res = await search({ name: '', category: '', minPrice: '' });

    expect(codes(res)).toEqual(['ROCK', 'JAZZ', 'CONF', 'FINAL']);
  });

  it.each([
    ['non-numeric minPrice', { minPrice: 'abc' }],
    ['negative maxPrice', { maxPrice: -5 }],
    ['malformed startDate', { startDate: 'not-a-date' }],
    ['minPrice above maxPrice', { minPrice: 100, maxPrice: 50 }],
    ['startDate after endDate', { startDate: '2099-02-01', endDate: '2099-01-01' }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});