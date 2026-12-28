import { type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { settled, tokenOf, type Screen } from './a11y-world';

export interface Look extends BrowserContextOptions {
  theme?: 'light' | 'dark';
}

/** Opens a screen as its player, in the state to be looked at, and closes it afterwards. */
export async function visit(
  browser: Browser,
  baseUrl: string,
  screen: Screen,
  { theme = 'light', ...options }: Look,
  check: (page: Page) => Promise<string[]>,
): Promise<string[]> {
  const context = await browser.newContext({
    baseURL: baseUrl,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
    ...options,
  });
  // A selector that finds nothing must not eat the whole test.
  context.setDefaultTimeout(8_000);
  let found: string[];
  try {
    const token = screen.as ? await tokenOf(baseUrl, screen.as) : null;
    await context.addInitScript(
      ([chosen, held]) => {
        localStorage.setItem('deuce.theme', chosen!);
        if (held) localStorage.setItem('deuce.token', held);
      },
      [theme, token],
    );
    const page = await context.newPage();
    await screen.prepare?.(page);
    await page.goto(screen.path);
    await settled(page);
    await screen.open?.(page);
    await page.waitForLoadState('networkidle');
    found = await check(page);
  } catch (error) {
    found = [`could not be looked at: ${String(error).split('\n').slice(0, 6).join(' ')}`];
  }
  await context.close();
  return found.map((line) => `${screen.name}: ${line}`);
}
