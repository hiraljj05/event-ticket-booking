import request from 'supertest';
import { createApp } from '../src/app';

const ORIGIN = 'https://eventhub.vercel.app';

describe('CORS', () => {
  it('allows any origin when no allow-list is configured', async () => {
    const res = await request(createApp()).get('/api/health').set('Origin', ORIGIN);

    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('allows a configured origin', async () => {
    const res = await request(createApp({ corsOrigin: ORIGIN })).get('/api/health').set('Origin', ORIGIN);

    expect(res.headers['access-control-allow-origin']).toBe(ORIGIN);
  });

  it('accepts a comma-separated list of origins', async () => {
    const app = createApp({ corsOrigin: `${ORIGIN}, http://localhost:5173` });

    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('does not allow other origins', async () => {
    const res = await request(createApp({ corsOrigin: ORIGIN }))
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers the browser preflight for the Authorization header', async () => {
    const res = await request(createApp({ corsOrigin: ORIGIN }))
      .options('/api/events')
      .set('Origin', ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-headers']).toMatch(/authorization/i);
  });
});