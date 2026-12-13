import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppLayout } from './AppLayout';

const { auth } = vi.hoisted(() => ({
  auth: {
    user: { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'user' },
    logout: vi.fn(),
  },
}));
vi.mock('../context/useAuth', () => ({ useAuth: () => auth }));

beforeEach(() => {
  auth.logout.mockReset();
  auth.user.role = 'user';
});

it('hides the Manage events link from regular users', () => {
  renderLayout();

  expect(screen.queryByRole('link', { name: /manage events/i })).not.toBeInTheDocument();
});

it('shows a Manage events link to admins', () => {
  auth.user.role = 'admin';

  renderLayout();

  expect(screen.getByRole('link', { name: /manage events/i })).toHaveAttribute('href', '/admin');
});

function renderLayout() {
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<p>Page content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  it('shows the brand, navigation links and the current page', () => {
    renderLayout();

    expect(screen.getByRole('link', { name: /eventhub/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^events$/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /my bookings/i })).toHaveAttribute('href', '/bookings');
    expect(screen.getByText('Page content')).toBeInTheDocument();
  });

  it("shows the logged-in user's name", () => {
    renderLayout();

    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
  });

  it('logs out when the Log out button is clicked', async () => {
    renderLayout();

    await userEvent.click(screen.getByRole('button', { name: /log out/i }));

    expect(auth.logout).toHaveBeenCalledTimes(1);
  });
});