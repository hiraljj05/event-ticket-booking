import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { LoginPage } from './LoginPage';

const { login } = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock('../context/useAuth', () => ({ useAuth: () => ({ login }) }));

beforeEach(() => {
  login.mockReset();
});

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<p>Register page</p>} />
        <Route path="/" element={<p>Home</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

async function submit(user: UserEvent, email: string, password: string) {
  if (email) await user.type(screen.getByLabelText(/email/i), email);
  if (password) await user.type(screen.getByLabelText(/password/i), password);
  await user.click(screen.getByRole('button', { name: /log in/i }));
}

describe('LoginPage', () => {
  it('renders the form with a link to registration', async () => {
    const user = renderPage();

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /create an account/i }));
    expect(screen.getByText('Register page')).toBeInTheDocument();
  });

  it('shows validation messages and does not call login when the form is empty', async () => {
    const user = renderPage();

    await submit(user, '', '');

    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address', async () => {
    const user = renderPage();

    await submit(user, 'not-an-email', 'Password123');

    expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('logs in with the entered credentials and goes to the home page', async () => {
    login.mockResolvedValue(undefined);
    const user = renderPage();

    await submit(user, ' asha@example.com ', 'Password123');

    expect(login).toHaveBeenCalledWith('asha@example.com', 'Password123');
    expect(await screen.findByText('Home')).toBeInTheDocument();
  });

  it("shows the server's error and stays on the page when login fails", async () => {
    login.mockRejectedValue(new ApiError(401, 'Invalid email or password'));
    const user = renderPage();

    await submit(user, 'asha@example.com', 'wrong-password');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: /log in/i })).toBeEnabled();
  });

  it('disables the button while the request is in flight', async () => {
    let finishLogin!: () => void;
    login.mockReturnValue(new Promise<void>((resolve) => (finishLogin = resolve)));
    const user = renderPage();

    await submit(user, 'asha@example.com', 'Password123');

    expect(await screen.findByRole('button', { name: /logging in/i })).toBeDisabled();

    finishLogin();
    expect(await screen.findByText('Home')).toBeInTheDocument();
  });
});