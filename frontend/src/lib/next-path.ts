export const DEFAULT_PATH = '/games';

// Only used to resolve a path; any origin that no real link can name would do.
const BASE = new URL('http://deuce.invalid');
// Pages that lead on somewhere else, so returning to one would go in a circle.
const PASSING_PAGES = ['/login', '/register', '/onboarding'];
// URL silently drops tabs and newlines, so these are refused before it sees them.
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

function isLocalPath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\');
}

/** The `next` query parameter as a safe place on this site to go after signing in. */
export function nextPath(value: string | null): string {
  if (!value || !isLocalPath(value) || CONTROL_CHARACTERS.test(value)) return DEFAULT_PATH;
  const url = new URL(value, BASE);
  const path = `${url.pathname}${url.search}${url.hash}`;
  // Resolving dots can turn "/.//host" into "//host", so the result is checked again.
  if (url.origin !== BASE.origin || !isLocalPath(path)) return DEFAULT_PATH;
  const page = url.pathname.replace(/\/+$/, '');
  return PASSING_PAGES.includes(page) ? DEFAULT_PATH : path;
}

/** A link to a passing page that remembers where the player was going. */
export function withNext(
  page: '/login' | '/register' | '/onboarding',
  next: string | null,
): string {
  return next === null ? page : `${page}?next=${encodeURIComponent(nextPath(next))}`;
}
