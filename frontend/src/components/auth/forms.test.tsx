import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, login, register } from '@/lib/api';
import { newAccount } from '@/lib/new-account';
import { sessionStore } from '@/lib/session';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams('next=/games/7'),
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  login: vi.fn(),
  register: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  newAccount.forget();
});

async function fillIn(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    await userEvent.type(screen.getByLabelText(label), value);
  }
}

async function createAccount() {
  render(<RegisterForm />);
  await fillIn({ Name: 'Ana', Email: 'ana@example.com', Password: 'long enough' });
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('LoginForm', () => {
  const submit = () => userEvent.click(screen.getByRole('button', { name: 'Log in' }));

  it('asks for empty fields without calling the API', async () => {
    render(<LoginForm />);

    await submit();

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Fill this in.');
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(login).not.toHaveBeenCalled();
  });

  it('shows a wrong password as a sentence and keeps what was typed', async () => {
    vi.mocked(login).mockRejectedValue(new ApiError(401, { detail: 'Wrong email or password' }));
    render(<LoginForm />);
    await fillIn({ Email: 'ana@example.com', Password: 'wrong' });

    await submit();

    expect(screen.getByRole('alert')).toHaveTextContent('Wrong email or password.');
    expect(screen.getByLabelText('Password')).toHaveValue('wrong');
  });

  it('says to wait after too many failed attempts', async () => {
    vi.mocked(login).mockRejectedValue(new ApiError(429, { detail: 'Too many attempts' }));
    render(<LoginForm />);
    await fillIn({ Email: 'ana@example.com', Password: 'wrong' });

    await submit();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Too many attempts. Try again in a few minutes.',
    );
  });

  it('sends only once and stores the token', async () => {
    vi.mocked(login).mockResolvedValue({ token: 'abc' });
    render(<LoginForm />);
    await fillIn({ Email: 'ana@example.com', Password: 'secret{Enter}{Enter}' });

    await submit();

    expect(login).toHaveBeenCalledExactlyOnceWith({
      email: 'ana@example.com',
      password: 'secret',
    });
    expect(sessionStore.getToken()).toBe('abc');
  });

  it('carries the destination to the other form', () => {
    render(<LoginForm />);

    const link = screen.getByRole('link', { name: 'Create an account' });

    expect(link).toHaveAttribute('href', '/register?next=%2Fgames%2F7');
  });
});

describe('RegisterForm', () => {
  it('puts each API error under its field and focuses the first', async () => {
    const errors = [
      { field: 'password', code: 'Size', message: 'size' },
      { field: 'email', code: 'Email', message: 'email' },
    ];
    vi.mocked(register).mockRejectedValue(new ApiError(400, { errors }));

    await createAccount();

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter a valid email address.',
    );
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'At least 8 characters Use at least 8 characters.',
    );
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(screen.getByLabelText('Name')).not.toHaveAttribute('aria-invalid');
  });

  it('logs in with the new credentials', async () => {
    vi.mocked(login).mockResolvedValue({ token: 'abc' });

    await createAccount();

    expect(login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'long enough' });
    expect(sessionStore.getToken()).toBe('abc');
  });

  it('sends the player to log in when the account exists but signing in failed', async () => {
    vi.mocked(login).mockRejectedValue(new ApiError(0, {}));

    await createAccount();

    expect(router.replace).toHaveBeenCalledWith('/login?next=%2Fgames%2F7');
    render(<LoginForm />);
    expect(screen.getByText('Your account is ready. Log in to continue.')).toBeVisible();
    expect(screen.getAllByLabelText('Email')[1]).toHaveValue('ana@example.com');
  });
});
