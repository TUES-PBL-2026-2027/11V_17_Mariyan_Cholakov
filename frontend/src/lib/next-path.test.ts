import { describe, expect, it } from 'vitest';
import { nextPath, withNext } from './next-path';

describe('nextPath', () => {
  it.each(['/games', '/games/7?tab=players#top', '/groups/3', '/design'])('keeps %s', (path) => {
    expect(nextPath(path)).toBe(path);
  });

  it.each([
    null,
    '',
    'games',
    'https://evil.example',
    'javascript:alert(1)',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/games\u0000',
    '/.//evil.example',
    '/games/..//evil.example',
    ' //evil.example',
    '/login',
    '/login?next=/games',
    '/register/',
    '/./login',
    '/onboarding',
    '/onboarding/',
    '/onboarding?next=/games',
    '/./onboarding',
  ])('turns %j into the games screen', (path) => {
    expect(nextPath(path)).toBe('/games');
  });
});

describe('withNext', () => {
  it('leaves a link alone when there is nowhere to remember', () => {
    expect(withNext('/register', null)).toBe('/register');
  });

  it('carries only a safe destination', () => {
    expect(withNext('/login', '/games?level=4')).toBe('/login?next=%2Fgames%3Flevel%3D4');
    expect(withNext('/login', '//evil.example')).toBe('/login?next=%2Fgames');
  });
});
