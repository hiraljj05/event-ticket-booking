import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, tokenStore } from './client';

const fetchMock = vi.fn();

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiRequest', () => {
  it('sends a GET and returns the parsed JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ id: 1 }]));

    const result = await apiRequest('/api/events');

    expect(result).toEqual([{ id: 1 }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events');
    expect(init.method).toBe('GET');
  });

  it('attaches the stored token as a Bearer header', async () => {
    tokenStore.set('abc123');
    fetchMock.mockResolvedValue(jsonResponse({}));

    await apiRequest('/api/events');

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc123');
  });

  it('sends no Authorization header when logged out', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await apiRequest('/api/events');

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('sends a JSON body with the right content type', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 5 }, 201));

    await apiRequest('/api/events/1/book', { method: 'POST', body: { tickets: 2 } });

    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ tickets: 2 }));
  });

  it('builds a query string and skips empty values', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));

    await apiRequest('/api/events/search', {
      query: { name: 'rock', venue: '', minPrice: 100, category: undefined },
    });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=rock&minPrice=100');
  });

  it('returns undefined for a 204 response', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    expect(await apiRequest('/api/events/1', { method: 'DELETE' })).toBeUndefined();
  });

  it("throws an ApiError carrying the server's message and status", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Event is sold out' }, 409));

    const failure = apiRequest('/api/events/1/book', { method: 'POST', body: { tickets: 1 } });

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ status: 409, message: 'Event is sold out' });
  });

  it('uses a generic message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));

    await expect(apiRequest('/api/events')).rejects.toMatchObject({
      status: 502,
      message: expect.stringMatching(/something went wrong/i),
    });
  });

  it('clears a stored token when the server answers 401', async () => {
    tokenStore.set('expired-token');
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Invalid or expired token' }, 401));

    await expect(apiRequest('/api/auth/me')).rejects.toBeInstanceOf(ApiError);

    expect(tokenStore.get()).toBeNull();
  });

  it('wraps network failures in an ApiError with status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(apiRequest('/api/events')).rejects.toMatchObject({
      status: 0,
      message: expect.stringMatching(/cannot reach the server/i),
    });
  });
});