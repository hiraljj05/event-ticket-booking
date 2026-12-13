import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth';
import { ApiError, tokenStore } from '../api/client';
import type { User } from '../api/types';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './useAuth';

vi.mock('../api/auth');

const asha: User = { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'user' };

beforeEach(() => {
  vi.resetAllMocks();
});

const renderAuth = () => renderHook(() => useAuth(), { wrapper: AuthProvider });

describe('AuthProvider', () => {
  it('starts logged out, without asking the server, when there is no token', () => {
    const { result } = renderAuth();

    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(authApi.fetchCurrentUser).not.toHaveBeenCalled();
  });

  it('restores the session from a stored token', async () => {
    tokenStore.set('stored-token');
    vi.mocked(authApi.fetchCurrentUser).mockResolvedValue(asha);

    const { result } = renderAuth();
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toEqual(asha);
  });

  it('logs out and clears a stored token the server rejects', async () => {
    tokenStore.set('stale-token');
    vi.mocked(authApi.fetchCurrentUser).mockRejectedValue(new ApiError(401, 'Invalid or expired token'));

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(tokenStore.get()).toBeNull();
  });

  it('login stores the token and sets the user', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt-1', user: asha });
    const { result } = renderAuth();

    await act(async () => {
      await result.current.login('asha@example.com', 'Password123');
    });

    expect(result.current.user).toEqual(asha);
    expect(tokenStore.get()).toBe('jwt-1');
  });

  it('login failure rethrows and leaves the user logged out', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'Invalid email or password'));
    const { result } = renderAuth();

    await act(async () => {
      await expect(result.current.login('asha@example.com', 'wrong')).rejects.toThrow(
        'Invalid email or password',
      );
    });

    expect(result.current.user).toBeNull();
    expect(tokenStore.get()).toBeNull();
  });

  it('register creates the account and then logs the user in', async () => {
    vi.mocked(authApi.register).mockResolvedValue(asha);
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt-2', user: asha });
    const { result } = renderAuth();

    await act(async () => {
      await result.current.register('Asha Rao', 'asha@example.com', 'Password123');
    });

    expect(authApi.register).toHaveBeenCalledWith('Asha Rao', 'asha@example.com', 'Password123');
    expect(authApi.login).toHaveBeenCalledWith('asha@example.com', 'Password123');
    expect(result.current.user).toEqual(asha);
    expect(tokenStore.get()).toBe('jwt-2');
  });

  it('register failure does not attempt a login', async () => {
    vi.mocked(authApi.register).mockRejectedValue(new ApiError(409, 'Email already registered'));
    const { result } = renderAuth();

    await act(async () => {
      await expect(
        result.current.register('Asha Rao', 'asha@example.com', 'Password123'),
      ).rejects.toThrow('Email already registered');
    });

    expect(authApi.login).not.toHaveBeenCalled();
    expect(result.current.user).toBeNull();
  });

  it('logout clears the user and the token', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt-1', user: asha });
    const { result } = renderAuth();
    await act(async () => {
      await result.current.login('asha@example.com', 'Password123');
    });

    act(() => result.current.logout());

    expect(result.current.user).toBeNull();
    expect(tokenStore.get()).toBeNull();
  });
});

describe('useAuth', () => {
  it('throws a helpful error when used outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/);

    spy.mockRestore();
  });
});