import { useSyncExternalStore } from 'react';
import { TOKEN_KEY } from './session-script';
import { createStoredValue } from './stored-value';

export { TOKEN_KEY };

export type Session =
  { status: 'unknown' } | { status: 'signedOut' } | { status: 'signedIn'; token: string };

export function createSessionStore(storage: () => Storage) {
  const { read, write, subscribe } = createStoredValue(TOKEN_KEY, storage);
  // Held for this visit only: it tells the player's own sign-out apart from a lost session.
  let isOwnSignOut = false;
  const change = (token: string | null, isSignOut: boolean) => {
    isOwnSignOut = isSignOut;
    write(token);
  };
  return {
    getToken: read,
    setToken: (token: string) => change(token, false),
    /** For a token that is no longer good. */
    clear: () => change(null, false),
    signOut: () => change(null, true),
    hasSignedOut: () => isOwnSignOut,
    subscribe,
  };
}

export const sessionStore = createSessionStore(() => window.localStorage);

// The server cannot know the token, so it and the hydrating client both say "unknown".
const serverToken = () => undefined;

function toSession(token: string | null | undefined): Session {
  if (token === undefined) return { status: 'unknown' };
  return token ? { status: 'signedIn', token } : { status: 'signedOut' };
}

export function useSession(): Session {
  return toSession(
    useSyncExternalStore(sessionStore.subscribe, sessionStore.getToken, serverToken),
  );
}
