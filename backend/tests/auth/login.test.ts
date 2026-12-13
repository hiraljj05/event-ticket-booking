import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { verifyToken } from '../../src/services/token.service';
import { createUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';
const app = createApp();

beforeEach(resetDatabase);

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/auth/login', () => {
  it('returns a valid JWT and the user for correct credentials', async () => {
    const { user, password } = await createUser({ email: 'asha@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, email: 'asha@example.com', role: 'user' });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(verifyToken(res.body.token)).toEqual({ id: user.id, role: 'user' });
  });

  it('rejects a wrong password with 401', async () => {
    await createUser({ email: 'asha@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'WrongPassword' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('gives the same 401 for an unknown email (no account enumeration)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it.each([
    ['missing email', { password: 'Password123' }],
    ['missing password', { email: 'asha@example.com' }],
    ['invalid email', { email: 'nope', password: 'Password123' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(app).post('/api/auth/login').send(body);
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me (authenticate middleware)', () => {
  it('rejects a request with no token (401)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects a malformed or invalid token (401)', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  it('returns the current user for a valid token', async () => {
    const { user, token } = await createUser({ email: 'asha@example.com' });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: user.id, email: 'asha@example.com' });
  });
});