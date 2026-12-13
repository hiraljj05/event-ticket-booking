import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '../api/types';
import { ProtectedRoute } from './ProtectedRoute';

const { auth } = vi.hoisted(() => ({ auth: { user: null as User | null, loading: false } }));
vi.mock('../context/useAuth', () => ({ useAuth: () => auth }));

const regular: User = { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'user' };

beforeEach(() => {
  auth.user = null;
  auth.loading = false;
});

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/" element={<p>Home page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/private" element={<p>Private page</p>} />
        </Route>
        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin" element={<p>Admin page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('shows a loading indicator while the session is being restored', () => {
    auth.loading = true;

    renderAt('/private');

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
    expect(screen.queryByText('Private page')).not.toBeInTheDocument();
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
  });

  it('redirects a logged-out visitor to the login page', () => {
    renderAt('/private');

    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows the page to a logged-in user', () => {
    auth.user = regular;

    renderAt('/private');

    expect(screen.getByText('Private page')).toBeInTheDocument();
  });

  it('sends a regular user away from an admin-only page', () => {
    auth.user = regular;

    renderAt('/admin');

    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets an admin into an admin-only page', () => {
    auth.user = { ...regular, role: 'admin' };

    renderAt('/admin');

    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });

  it('sends a logged-out visitor to login even for an admin-only page', () => {
    renderAt('/admin');

    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
});