type Listener = () => void;

type BrowserStorage = () => Storage;

function store(storage: Storage, key: string, value: string | null): void {
  if (value === null) storage.removeItem(key);
  else storage.setItem(key, value);
}

function readStored(storage: BrowserStorage, key: string, fallback: string | null) {
  try {
    return storage().getItem(key);
  } catch {
    return fallback;
  }
}

// Private modes can refuse to store or even to read, and the app still has to work.
function createBox(key: string, storage: BrowserStorage) {
  let memoryValue: string | null = null;
  let isStorageBroken = false;
  const read = () => (isStorageBroken ? memoryValue : readStored(storage, key, memoryValue));
  const write = (value: string | null): void => {
    memoryValue = value;
    try {
      store(storage(), key, value);
      isStorageBroken = false;
    } catch {
      isStorageBroken = true;
    }
  };
  return { read, write };
}

function createListeners(key: string) {
  const listeners = new Set<Listener>();
  const notify = () => listeners.forEach((listener) => listener());
  const subscribe = (listener: Listener) => {
    // A null key means another tab cleared the whole storage.
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener();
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

/** One text kept on the device, which other tabs and React can follow. */
export function createStoredValue(key: string, storage: BrowserStorage) {
  const box = createBox(key, storage);
  const { notify, subscribe } = createListeners(key);
  const write = (value: string | null) => {
    box.write(value);
    notify();
  };
  return { read: box.read, write, subscribe };
}
