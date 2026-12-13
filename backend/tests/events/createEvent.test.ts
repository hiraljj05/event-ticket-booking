import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, createUser } from '../helpers/auth';
import { eventInput } from '../helpers/events';
import { resetDatabase } from '../helpers/db';

const app = createApp();

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

const post = (token: string | null, body: object) => {
  const req = request(app).post('/api/events');
  return (token ? req.set('Authorization', bearer(token)) : req).send(body);
};

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const { token } = await createUser({ role: 'admin' });
    const input = eventInput();

    const res = await post(token, input);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      code: input.code, name: input.name, venue: input.venue,
      category: input.category, price: input.price, seatsAvailable: input.seatsAvailable,
    });
    expect(res.body.id).toBeDefined();
    expect(new Date(res.body.dateTime).toISOString()).toBe(input.dateTime);
    expect(await prisma.event.count()).toBe(1);
  });

  it('normalises the code to upper case and the category to lower case', async () => {
    const { token } = await createUser({ role: 'admin' });

    const res = await post(token, eventInput({ code: 'rock-01', category: 'Concert' }));

    expect(res.status).toBe(201);
    expect(res.body.code).toBe('ROCK-01');
    expect(res.body.category).toBe('concert');
  });

  it('rejects an unauthenticated request with 401', async () => {
    const res = await post(null, eventInput());
    expect(res.status).toBe(401);
  });

  it('rejects a non-admin with 403 and creates nothing', async () => {
    const { token } = await createUser({ role: 'user' });

    const res = await post(token, eventInput());

    expect(res.status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  it.each([
    ['missing code', { code: undefined }],
    ['blank name', { name: '   ' }],
    ['missing venue', { venue: undefined }],
    ['missing category', { category: undefined }],
    ['invalid date', { dateTime: 'next friday' }],
    ['negative price', { price: -1 }],
    ['non-numeric price', { price: 'free' }],
    ['fractional seats', { seatsAvailable: 2.5 }],
    ['negative seats', { seatsAvailable: -5 }],
  ])('rejects %s with 400 and creates nothing', async (_label, overrides) => {
    const { token } = await createUser({ role: 'admin' });

    const res = await post(token, eventInput(overrides));

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects a duplicate event code with 409', async () => {
    const { token } = await createUser({ role: 'admin' });
    await post(token, eventInput({ code: 'DUP-1' }));

    const res = await post(token, eventInput({ code: 'DUP-1', name: 'Other show' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
    expect(await prisma.event.count()).toBe(1);
  });

  it('treats event codes as case-insensitive', async () => {
    const { token } = await createUser({ role: 'admin' });
    await post(token, eventInput({ code: 'DUP-1' }));

    const res = await post(token, eventInput({ code: 'dup-1' }));

    expect(res.status).toBe(409);
  });
});