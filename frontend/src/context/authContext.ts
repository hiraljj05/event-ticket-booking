import { createContext } from 'react';
import type { User } from '../api/types';

export interface AuthContextValue {
  /** The logged-in user, or null when logged out. */
  user: User | null;
  /** True while a stored token is being checked on page load. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
