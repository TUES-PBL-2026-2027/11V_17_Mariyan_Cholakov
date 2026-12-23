import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSessionStore, sessionStore, TOKEN_KEY, useSession } from './session';

afterEach(() => localStorage.clear());

function brokenStorage(): Storage {
  const refuse = () => {
    throw new DOMException('refused', 'SecurityError');
  };
  return { getItem: refuse, setItem: refuse, removeItem: refuse } as unknown as Storage;
}

describe('useSession', () => {
  it('is signed out without a token and signed in with one', () => {
    const { result } = renderHook(useSession);
    expect(result.current).toEqual({ status: 'signedOut' });

    act(() => sessionStore.setToken('abc'));

    expect(result.current).toEqual({ status: 'signedIn', token: 'abc' });
    expect(localStorage.getItem(TOKEN_KEY)).toBe('abc');
  });

  it('is unknown while the server renders', async () => {
    const { renderToString } = await import('react-dom/server');
    const { createElement } = await import('react');

    const html = renderToString(createElement(() => useSession().status));

    expect(html).toBe('unknown');
  });

  it('follows a sign-out in another tab', () => {
    sessionStore.setToken('abc');
    const { result } = renderHook(useSession);

    act(() => {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new StorageEvent('storage', { key: TOKEN_KEY }));
    });

    expect(result.current).toEqual({ status: 'signedOut' });
  });
});

describe('a store whose storage throws', () => {
  it('keeps the token in memory', () => {
    const store = createSessionStore(brokenStorage);
    const listener = vi.fn();
    store.subscribe(listener);

    store.setToken('abc');

    expect(store.getToken()).toBe('abc');
    expect(listener).toHaveBeenCalledOnce();
    store.clear();
    expect(store.getToken()).toBeNull();
  });

  it('keeps the token when only writing is refused', () => {
    const store = createSessionStore(() => ({ ...brokenStorage(), getItem: () => null }));

    store.setToken('abc');

    expect(store.getToken()).toBe('abc');
  });
});
