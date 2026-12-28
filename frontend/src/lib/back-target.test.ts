import { afterEach, describe, expect, it, vi } from 'vitest';
import { returnTo } from './back-target';

const router = { back: vi.fn(), replace: vi.fn() };

function historyOf(...paths: string[]) {
  const entries = paths.map((path) => ({ url: `https://deuce.test${path}` }));
  const currentEntry = { index: paths.length - 1 };
  vi.stubGlobal('navigation', { entries: () => entries, currentEntry });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('returning to the screen before', () => {
  it('goes back when that screen is right behind', () => {
    historyOf('/games', '/matches/9', '/matches/9/dispute');

    returnTo('/matches/9', router);

    expect(router.back).toHaveBeenCalledOnce();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it.each([
    ['another screen is behind', () => historyOf('/games', '/matches/9/dispute')],
    ['nothing is behind', () => historyOf('/matches/9/dispute')],
    ['the browser does not tell', () => vi.stubGlobal('navigation', undefined)],
  ])('takes the place of the screen when %s', (_, arrange) => {
    arrange();

    returnTo('/matches/9', router);

    expect(router.replace).toHaveBeenCalledWith('/matches/9');
    expect(router.back).not.toHaveBeenCalled();
  });
});
