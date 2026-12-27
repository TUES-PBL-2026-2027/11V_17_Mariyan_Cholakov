import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApi } from '@/lib/api';
import { sessionStore } from '@/lib/session';
import { JoinBar } from './JoinBar';

const router = { replace: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const fetchStub = vi.fn<typeof fetch>();
const JOIN = { name: 'Join the group' };

function respond(status: number, body: object = {}) {
  fetchStub.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

async function join() {
  render(<JoinBar code="x7Kp" />);
  await userEvent.click(screen.getByRole('button', JOIN));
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
  it('leads through signing up or in and back to the invite', () => {
    render(<JoinBar code="x7Kp" />);

    expect(screen.getByRole('link', JOIN)).toHaveAttribute('href', '/register?next=%2Fj%2Fx7Kp');
    const logIn = screen.getByRole('link', { name: 'Log in' });
    expect(logIn).toHaveAttribute('href', '/login?next=%2Fj%2Fx7Kp');
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it("has the links in the server's page, hidden for a stored session", () => {
    const page = document.createElement('div');

    page.innerHTML = renderToString(<JoinBar code="x7Kp" />);

    const link = page.querySelector('a[href^="/register"]');
    expect(link?.closest('.session-stored\\:hidden')).not.toBeNull();
    expect(page.querySelector('[aria-busy]')?.closest('.hidden')).not.toBeNull();
  });
});

describe('signed in', () => {
  beforeEach(() => sessionStore.setToken('abc'));

  it('joins and replaces the invite with the group', async () => {
    respond(200, { id: 5 });

    await join();

    expect(fetchStub.mock.lastCall![0]).toBe('/api/groups/join/x7Kp');
    expect(router.replace).toHaveBeenCalledWith('/groups/5');
  });

  it('joins once when pressed twice', async () => {
    fetchStub.mockReturnValue(new Promise(() => {}));
    render(<JoinBar code="x7Kp" />);

    await userEvent.dblClick(screen.getByRole('button', JOIN));

    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it.each([
    [409, "You're already in this group."],
    [404, 'This invite link no longer works. Ask the group for a new one.'],
  ])('replaces the button after a %i, and leads to the groups', async (status, sentence) => {
    respond(status);

    await join();

    expect(await screen.findByText(sentence)).toHaveFocus();
    expect(screen.queryByRole('button', JOIN)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to groups' })).toHaveAttribute('href', '/groups');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('says that the server could not be reached and can be pressed again', async () => {
    fetchStub.mockRejectedValueOnce(new TypeError('offline'));
    await join();
    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    respond(200, { id: 5 });

    await userEvent.click(screen.getByRole('button', JOIN));

    expect(router.replace).toHaveBeenCalledWith('/groups/5');
  });

  it('turns into the signed-out offer when the token has expired', async () => {
    respond(401);

    await join();

    expect(await screen.findByRole('link', JOIN)).toBeInTheDocument();
    expect(sessionStore.getToken()).toBeNull();
  });
});
