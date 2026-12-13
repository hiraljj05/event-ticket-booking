import { apiRequest } from './client';
import type { User } from './types';

export interface LoginResponse {
  token: string;
  user: User;
}

export const login = (email: string, password: string) =>
  apiRequest<LoginResponse>('/api/auth/login', { method: 'POST', body: { email, password } });

export const register = (name: string, email: string, password: string) =>
  apiRequest<User>('/api/auth/register', { method: 'POST', body: { name, email, password } });

export const fetchCurrentUser = () => apiRequest<User>('/api/auth/me');