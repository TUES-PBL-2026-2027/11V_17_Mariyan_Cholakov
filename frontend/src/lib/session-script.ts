// Apart from session.ts, because the root layout runs on the server and cannot import a hook.
export const TOKEN_KEY = 'deuce.token';

/*
 * Runs in the head. A share page arrives with the signed-out buttons, which work without
 * JavaScript; this lets CSS hide them before a signed-in player's browser paints them.
 */
export const SESSION_SCRIPT = `try {
  if (localStorage.getItem('${TOKEN_KEY}')) document.documentElement.dataset.session = 'stored';
} catch {
  // A browser that refuses storage holds no session, so the buttons are right.
}`;
