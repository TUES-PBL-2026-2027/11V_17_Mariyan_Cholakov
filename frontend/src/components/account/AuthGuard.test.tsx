import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppSetup } from '@/components/AppSetup';
import { sessionStore } from '@/lib/session';
import { useAccount } from './AccountContext';
import { AuthGuard } from './AuthGuard';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const ACCOUNT = { id: 1, email: 'ana@example.com', displayName: 'Ana' };

function Name() {
  return <p>{useAccount().displayName}</p>;
}

function respond(status: number, body: object) {
  return new Response(JSON.stringify(body), { status });
}

function renderGuard() {
  render(
    <>
      <AppSetup />
      <AuthGuard>
        <Name />
      </AuthGuard>
    </>,
  );
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState(null, '', '/games?level=4');
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('AuthGuard', () => {
  it('sends a signed-out visitor to log in and back', () => {
    renderGuard();

    expect(router.replace).toHaveBeenCalledWith('/login?next=%2Fgames%3Flevel%3D4');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks for the account with the token and provides it', async () => {
    sessionStore.setToken('abc');
    fetchMock.mockResolvedValue(respond(200, ACCOUNT));

    renderGuard();

    expect(await screen.findByText('Ana')).toBeVisible();
    expect(fetchMock.mock.lastCall![1]?.headers).toEqual({ Authorization: 'Bearer abc' });
  });

  it('keeps the session through a network failure and can retry', async () => {
    sessionStore.setToken('abc');
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    fetchMock.mockResolvedValue(respond(200, ACCOUNT));
    renderGuard();
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(sessionStore.getToken()).toBe('abc');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Ana')).toBeVisible();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('keeps the session when the server fails', async () => {
    sessionStore.setToken('abc');
    fetchMock.mockResolvedValue(respond(503, {}));

    renderGuard();

    expect(await screen.findByRole('alert')).toBeVisible();
    expect(sessionStore.getToken()).toBe('abc');
  });

  it('signs out on 401', async () => {
    sessionStore.setToken('expired');
    fetchMock.mockResolvedValue(respond(401, {}));

    renderGuard();

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(sessionStore.getToken()).toBeNull();
  });
});
