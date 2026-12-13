import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCurrentUser, login, register } from './auth';
import { apiRequest } from './client';

vi.mock('./client', () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  vi.mocked(apiRequest).mockReset();
});

describe('auth API', () => {
  it('login posts the credentials', async () => {
    await login('asha@example.com', 'Password123');

    expect(apiRequest).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      body: { email: 'asha@example.com', password: 'Password123' },
    });
  });

  it('register posts name, email and password', async () => {
    await register('Asha Rao', 'asha@example.com', 'Password123');

    expect(apiRequest).toHaveBeenCalledWith('/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Rao', email: 'asha@example.com', password: 'Password123' },
    });
  });

  it('fetchCurrentUser requests /api/auth/me', async () => {
    await fetchCurrentUser();

    expect(apiRequest).toHaveBeenCalledWith('/api/auth/me');
  });
});