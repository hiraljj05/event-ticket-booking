import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { RegisterPage } from './RegisterPage';

const { register } = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('../context/useAuth', () => ({ useAuth: () => ({ register }) }));

beforeEach(() => {
  register.mockReset();
});

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/" element={<p>Home</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

async function submit(user: UserEvent, name: string, email: string, password: string) {
  if (name) await user.type(screen.getByLabelText(/^name$/i), name);
  if (email) await user.type(screen.getByLabelText(/email/i), email);
  if (password) await user.type(screen.getByLabelText(/password/i), password);
  await user.click(screen.getByRole('button', { name: /create account/i }));
}

describe('RegisterPage', () => {
  it('renders the form with a link to login', async () => {
    const user = renderPage();

    expect(screen.getByLabelText(/^name$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /log in/i }));
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows validation messages and does not register when the form is empty', async () => {
    const user = renderPage();

    await submit(user, '', '', '');

    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address', async () => {
    const user = renderPage();

    await submit(user, 'Asha Rao', 'nope', 'Password123');

    expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('requires a password of at least 8 characters', async () => {
    const user = renderPage();

    await submit(user, 'Asha Rao', 'asha@example.com', 'short');

    expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('registers with trimmed values and goes to the home page', async () => {
    register.mockResolvedValue(undefined);
    const user = renderPage();

    await submit(user, ' Asha Rao ', ' asha@example.com ', 'Password123');

    expect(register).toHaveBeenCalledWith('Asha Rao', 'asha@example.com', 'Password123');
    expect(await screen.findByText('Home')).toBeInTheDocument();
  });

  it("shows the server's error, such as a duplicate email", async () => {
    register.mockRejectedValue(new ApiError(409, 'Email already registered'));
    const user = renderPage();

    await submit(user, 'Asha Rao', 'asha@example.com', 'Password123');

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered');
    expect(screen.getByRole('button', { name: /create account/i })).toBeEnabled();
  });

  it('disables the button while the request is in flight', async () => {
    let finishRegister!: () => void;
    register.mockReturnValue(new Promise<void>((resolve) => (finishRegister = resolve)));
    const user = renderPage();

    await submit(user, 'Asha Rao', 'asha@example.com', 'Password123');

    expect(await screen.findByRole('button', { name: /creating account/i })).toBeDisabled();

    finishRegister();
    expect(await screen.findByText('Home')).toBeInTheDocument();
  });
});