import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, createUser } from '../helpers/auth';
import { createEventInDb } from '../helpers/events';
import { resetDatabase } from '../helpers/db';

const app = createApp();

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

const put = (token: string, id: number | string, body: object) =>
  request(app).put(`/api/events/${id}`).set('Authorization', bearer(token)).send(body);

describe('PUT /api/events/:id', () => {
  it('lets an admin update some fields and leaves the others alone', async () => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb();

    const res = await put(token, event.id, { name: 'New Name', price: 1500 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'New Name', price: 1500, venue: event.venue });
  });

  it('allows saving an event with its own existing code', async () => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb({ code: 'KEEP-1' });

    const res = await put(token, event.id, { code: 'KEEP-1', name: 'Renamed' });

    expect(res.status).toBe(200);
  });

  it('rejects changing the code to one that another event uses (409)', async () => {
    const { token } = await createUser({ role: 'admin' });
    await createEventInDb({ code: 'TAKEN-1' });
    const other = await createEventInDb({ code: 'OTHER-1' });

    const res = await put(token, other.id, { code: 'TAKEN-1' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
    const unchanged = await prisma.event.findUnique({ where: { id: other.id } });
    expect(unchanged?.code).toBe('OTHER-1');
  });

  it('ignores seatsAvailable (seats change only via booking and add-seats)', async () => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb({ seatsAvailable: 100 });

    const res = await put(token, event.id, { seatsAvailable: 5000, name: 'Edited' });

    expect(res.status).toBe(200);
    const stored = await prisma.event.findUnique({ where: { id: event.id } });
    expect(stored?.seatsAvailable).toBe(100);
  });

  it('rejects an empty update with 400', async () => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb();

    const res = await put(token, event.id, {});

    expect(res.status).toBe(400);
  });

  it('rejects invalid values with 400', async () => {
    const { token } = await createUser({ role: 'admin' });
    const event = await createEventInDb();

    const res = await put(token, event.id, { price: -10 });

    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown event', async () => {
    const { token } = await createUser({ role: 'admin' });

    const res = await put(token, 999999, { name: 'Ghost' });

    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const { token } = await createUser({ role: 'admin' });

    const res = await put(token, 'abc', { name: 'Bad id' });

    expect(res.status).toBe(400);
  });

  it('rejects a non-admin with 403 and changes nothing', async () => {
    const { token } = await createUser({ role: 'user' });
    const event = await createEventInDb({ name: 'Original' });

    const res = await put(token, event.id, { name: 'Hacked' });

    expect(res.status).toBe(403);
    const stored = await prisma.event.findUnique({ where: { id: event.id } });
    expect(stored?.name).toBe('Original');
  });
});