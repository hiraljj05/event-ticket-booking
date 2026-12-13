import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, createUser } from '../helpers/auth';
import { createEventInDb, inDays } from '../helpers/events';
import { resetDatabase } from '../helpers/db';

const app = createApp();

beforeEach(resetDatabase);
afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/events', () => {
  it('rejects an unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('returns only upcoming events, soonest first', async () => {
    const { token } = await createUser();
    await createEventInDb({ code: 'LATER', dateTime: inDays(10) });
    await createEventInDb({ code: 'SOON', dateTime: inDays(2) });
    await createEventInDb({ code: 'PAST', dateTime: inDays(-1) });

    const res = await request(app).get('/api/events').set('Authorization', bearer(token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });

  it('still lists sold-out events so the UI can show them as sold out', async () => {
    const { token } = await createUser();
    await createEventInDb({ code: 'SOLD', seatsAvailable: 0 });

    const res = await request(app).get('/api/events').set('Authorization', bearer(token));

    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ code: 'SOLD', seatsAvailable: 0 });
  });

  it('returns an empty list when nothing is upcoming', async () => {
    const { token } = await createUser();

    const res = await request(app).get('/api/events').set('Authorization', bearer(token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});