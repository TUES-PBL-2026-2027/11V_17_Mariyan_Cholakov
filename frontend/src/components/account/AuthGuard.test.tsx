import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppSetup } from '@/components/AppSetup';
import { sessionStore } from '@/lib/session';
import { useAccount } from './AccountContext';
import { AuthGuard } from './AuthGuard';
import { RequireProfile } from './RequireProfile';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const ACCOUNT = { id: 1, email: 'ana@example.com', displayName: 'Ana' };
const PROFILE = { ntrp: 3.5, birthYear: 1990, districtId: 2, districtName: 'x', reliability: 100 };

function Name() {
  return <p>{useAccount().displayName}</p>;
}

function respond(status: number, body: object) {
  return new Response(JSON.stringify(body), { status });
}

function renderGuard(screenToShow = <Name />) {
  render(
    <>
      <AppSetup />
      <AuthGuard>{screenToShow}</AuthGuard>
    </>,
  );
}

const fetchMock = vi.fn<typeof fetch>();

// A new Response each time, because a body can be read only once.
function serve(profileStatus = 200) {
  fetchMock.mockImplementation(async (url) =>
    String(url).endsWith('/profile') ? respond(profileStatus, PROFILE) : respond(200, ACCOUNT),
  );
}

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
    serve();

    renderGuard();

    expect(await screen.findByText('Ana')).toBeVisible();
    expect(fetchMock.mock.lastCall![1]?.headers).toEqual({ Authorization: 'Bearer abc' });
  });

  it('keeps the session through a network failure and can retry', async () => {
    sessionStore.setToken('abc');
    serve();
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    renderGuard();
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(sessionStore.getToken()).toBe('abc');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Ana')).toBeVisible();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('keeps the session when the server fails', async () => {
    sessionStore.setToken('abc');
    fetchMock.mockImplementation(async () => respond(503, {}));

    renderGuard();

    expect(await screen.findByRole('alert')).toBeVisible();
    expect(sessionStore.getToken()).toBe('abc');
  });

  it('shows an error with a retry when only the profile fails', async () => {
    sessionStore.setToken('abc');
    serve(500);
    renderGuard();
    expect(await screen.findByRole('alert')).toBeVisible();
    serve();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Ana')).toBeVisible();
  });

  it('sends a player without a profile to onboarding and remembers the page', async () => {
    sessionStore.setToken('abc');
    serve(404);

    renderGuard(
      <RequireProfile>
        <Name />
      </RequireProfile>,
    );

    await vi.waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith('/onboarding?next=%2Fgames%3Flevel%3D4'),
    );
    expect(screen.queryByText('Ana')).not.toBeInTheDocument();
  });

  it('sends a player who signed out to the welcome screen, with no page to return to', async () => {
    sessionStore.setToken('abc');
    serve();
    renderGuard();
    await screen.findByText('Ana');

    act(() => sessionStore.signOut());

    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('signs out on 401', async () => {
    sessionStore.setToken('expired');
    fetchMock.mockImplementation(async () => respond(401, {}));

    renderGuard();

    await vi.waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith('/login?next=%2Fgames%3Flevel%3D4'),
    );
    expect(sessionStore.getToken()).toBeNull();
  });
});
