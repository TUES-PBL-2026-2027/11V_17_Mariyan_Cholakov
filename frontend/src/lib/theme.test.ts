import { afterEach, describe, expect, it } from 'vitest';
import { createThemeStore, followTheme, themeStore } from './theme';
import { THEME_KEY, THEME_SCRIPT } from './theme-script';

const root = document.documentElement;

afterEach(() => {
  localStorage.clear();
  delete root.dataset.theme;
});

function brokenStorage(): Storage {
  const refuse = () => {
    throw new DOMException('refused', 'SecurityError');
  };
  return { getItem: refuse, setItem: refuse, removeItem: refuse } as unknown as Storage;
}

describe('the theme store', () => {
  it('is light until dark is chosen, and keeps the choice', () => {
    expect(themeStore.getTheme()).toBe('light');

    themeStore.setTheme('dark');

    expect(createThemeStore(() => localStorage).getTheme()).toBe('dark');
  });

  it('reads an unknown stored value as light', () => {
    localStorage.setItem(THEME_KEY, 'sepia');

    expect(themeStore.getTheme()).toBe('light');
  });

  it('keeps the choice for the visit when storage is refused', () => {
    const store = createThemeStore(brokenStorage);

    store.setTheme('dark');

    expect(store.getTheme()).toBe('dark');
  });

  it('sets the page to the theme, also when another tab changes it', () => {
    const stop = followTheme();
    themeStore.setTheme('dark');
    expect(root.dataset.theme).toBe('dark');

    localStorage.removeItem(THEME_KEY);
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY }));

    expect(root.dataset.theme).toBeUndefined();
    stop();
  });

  it('has a head script that applies a stored dark choice', () => {
    localStorage.setItem(THEME_KEY, 'dark');

    new Function(THEME_SCRIPT)();

    expect(root.dataset.theme).toBe('dark');
  });
});
