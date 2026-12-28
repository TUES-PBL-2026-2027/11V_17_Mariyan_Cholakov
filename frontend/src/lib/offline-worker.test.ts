import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerOfflineWorker } from './offline-worker';

function giveServiceWorkers(register: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'serviceWorker', { value: { register }, configurable: true });
}

afterEach(() => {
  vi.unstubAllEnvs();
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('registerOfflineWorker', () => {
  it('registers the worker in a production build', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const register = vi.fn(() => Promise.resolve());
    giveServiceWorkers(register);

    registerOfflineWorker();

    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('registers nothing in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const register = vi.fn(() => Promise.resolve());
    giveServiceWorkers(register);

    registerOfflineWorker();

    expect(register).not.toHaveBeenCalled();
  });

  it('does nothing in a browser without service workers', () => {
    vi.stubEnv('NODE_ENV', 'production');

    expect(registerOfflineWorker).not.toThrow();
  });
});
