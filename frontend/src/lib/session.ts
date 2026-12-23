import { useSyncExternalStore } from 'react';

export const TOKEN_KEY = 'deuce.token';

export type Session =
  { status: 'unknown' } | { status: 'signedOut' } | { status: 'signedIn'; token: string };

type Listener = () => void;

function store(storage: Storage, token: string | null): void {
  if (token === null) storage.removeItem(TOKEN_KEY);
  else storage.setItem(TOKEN_KEY, token);
}

function readStored(storage: () => Storage, fallback: string | null): string | null {
  try {
    return storage().getItem(TOKEN_KEY);
  } catch {
    return fallback;
  }
}

// Private modes can refuse to store or even to read, and the app still has to work.
function createTokenBox(storage: () => Storage) {
  let memoryToken: string | null = null;
  let isStorageBroken = false;
  const read = () => (isStorageBroken ? memoryToken : readStored(storage, memoryToken));
  const write = (token: string | null): void => {
    memoryToken = token;
    try {
      store(storage(), token);
      isStorageBroken = false;
    } catch {
      isStorageBroken = true;
    }
  };
  return { read, write };
}

function createListeners() {
  const listeners = new Set<Listener>();
  const notify = () => listeners.forEach((listener) => listener());
  const subscribe = (listener: Listener) => {
    // A null key means another tab cleared the whole storage.
    const onStorage = ({ key }: StorageEvent) => {
      if (key === TOKEN_KEY || key === null) listener();
    };
    listeners.add(listener);
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  };
  return { notify, subscribe };
}

export function createSessionStore(storage: () => Storage) {
  const box = createTokenBox(storage);
  const { notify, subscribe } = createListeners();
  const change = (token: string | null) => {
    box.write(token);
    notify();
  };
  return {
    getToken: box.read,
    setToken: (token: string) => change(token),
    clear: () => change(null),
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
