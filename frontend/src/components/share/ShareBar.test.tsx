import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApi } from '@/lib/api';
import { sessionStore } from '@/lib/session';
import type { ShareState } from '@/lib/share-state';
import { ShareBar } from './ShareBar';

const router = { replace: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const fetchStub = vi.fn<typeof fetch>();
const JOIN = { name: 'Join game' };

function respond(status: number, body: object = {}) {
  fetchStub.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

const bar = (state: ShareState = 'open', format: 'SINGLES' | 'DOUBLES' = 'SINGLES') => (
  <ShareBar code="x7Kp" format={format} state={state} />
);

function signIn() {
  sessionStore.setToken('abc');
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchStub);
  configureApi({ getToken: sessionStore.getToken, onUnauthorized: sessionStore.clear });
});

afterEach(() => {
  fetchStub.mockReset();
  router.replace.mockReset();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('signed out', () => {
  it('leads through signing up or in and back to the link', () => {
    render(bar());

    expect(screen.getByRole('link', JOIN)).toHaveAttribute('href', '/register?next=%2Fg%2Fx7Kp');
    const logIn = screen.getByRole('link', { name: 'Log in' });
    expect(logIn).toHaveAttribute('href', '/login?next=%2Fg%2Fx7Kp');
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('offers doubles as doubles', () => {
    render(bar('open', 'DOUBLES'));

    expect(screen.getByRole('link', { name: 'Join doubles' })).toBeInTheDocument();
  });

  it.each([
    ['full', 'Full'],
    ['started', 'Already started'],
  ] as const)('says why a game that is %s cannot be joined', (state, sentence) => {
    render(bar(state));

    expect(screen.getByText(sentence)).toBeInTheDocument();
    expect(screen.queryByRole('link', JOIN)).not.toBeInTheDocument();
    const another = screen.getByRole('link', { name: 'Find another game' });
    expect(another).toHaveAttribute('href', '/games');
  });

  it('only leads to other games when the game is cancelled', () => {
    render(bar('cancelled'));

    expect(screen.queryByRole('link', JOIN)).not.toBeInTheDocument();
    const another = screen.getByRole('link', { name: 'Find another game' });
    expect(another).toHaveAttribute('href', '/games');
  });
});

describe('on the server', () => {
  it('has the links for a browser without JavaScript, and hides them for a stored session', () => {
    const page = document.createElement('div');
    page.innerHTML = renderToString(bar());

    const join = page.querySelector('a[href^="/register"]');
    expect(join?.closest('.session-stored\\:hidden')).not.toBeNull();
    expect(page.querySelector('[aria-busy]')?.closest('.hidden')).not.toBeNull();
  });
});

describe('signed in', () => {
  it('goes on to the game page without offering to sign up', async () => {
    signIn();
    respond(200, { id: 5 });

    render(bar());

    expect(screen.queryByRole('link', JOIN)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opening the game' })).toBeInTheDocument();
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/games/5'));
  });

  it('offers the game instead of leaving again when the player came back', async () => {
    signIn();
    respond(200, { id: 5 });
    vi.stubGlobal('navigation', { canGoForward: true });

    render(bar());

    const open = await screen.findByRole('link', { name: 'Open the game' });
    expect(open).toHaveAttribute('href', '/games/5');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('says so when the game is for a group the player is not in', async () => {
    signIn();
    respond(404);

    render(bar());

    expect(await screen.findByText("This game is for a group you aren't in.")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('turns into the signed-out offer when the token has expired', async () => {
    signIn();
    respond(401);

    render(bar());

    expect(await screen.findByRole('link', JOIN)).toBeInTheDocument();
    expect(sessionStore.getToken()).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('asks again after a failure', async () => {
    signIn();
    respond(500);
    respond(200, { id: 5 });
    render(bar());

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/games/5'));
  });
});
