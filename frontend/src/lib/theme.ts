import { useSyncExternalStore } from 'react';
import { createStoredValue } from './stored-value';
import { DARK_THEME, THEME_KEY } from './theme-script';

export type Theme = 'light' | typeof DARK_THEME;

// Light unless dark was chosen, whatever the device is set to.
function toTheme(value: string | null): Theme {
  return value === DARK_THEME ? DARK_THEME : 'light';
}

export function createThemeStore(storage: () => Storage) {
  const { read, write, subscribe } = createStoredValue(THEME_KEY, storage);
  return {
    getTheme: () => toTheme(read()),
    setTheme: (theme: Theme) => write(theme),
    subscribe,
  };
}

export const themeStore = createThemeStore(() => window.localStorage);

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === DARK_THEME) root.dataset.theme = theme;
  else delete root.dataset.theme;
  // The browser's bar sits against the header. Its colour is read, so no hex is repeated here.
  const color = getComputedStyle(root).getPropertyValue('--header').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

/** Keeps the page in the chosen theme, also when another tab changes it. */
export function followTheme(): () => void {
  const apply = () => applyTheme(themeStore.getTheme());
  apply();
  return themeStore.subscribe(apply);
}

const serverTheme = (): Theme => 'light';

export function useTheme(): Theme {
  return useSyncExternalStore(themeStore.subscribe, themeStore.getTheme, serverTheme);
}
