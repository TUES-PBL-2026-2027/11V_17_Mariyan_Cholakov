// Apart from theme.ts, because the root layout runs on the server and cannot import a hook.
export const THEME_KEY = 'deuce.theme';
export const DARK_THEME = 'dark';

/** Runs in the head, so that a dark screen is never painted light first. */
export const THEME_SCRIPT = `try {
  if (localStorage.getItem('${THEME_KEY}') === '${DARK_THEME}') {
    document.documentElement.dataset.theme = '${DARK_THEME}';
  }
} catch {
  // A browser that refuses storage has no choice to show, so it stays light.
}`;
