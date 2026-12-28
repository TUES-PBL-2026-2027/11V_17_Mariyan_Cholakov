import { expect, type Browser, type Page } from '@playwright/test';
import { logIn } from './feed';
import type { Credentials } from './users';

/** A second player's own window, signed in. */
export async function signedIn(browser: Browser, baseUrl: string, credentials: Credentials) {
  const context = await browser.newContext({ baseURL: baseUrl, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await logIn(page, credentials);
  return page;
}

/** Asks, and answers once the question takes an answer. */
export async function answer(page: Page, action: string, confirm: string) {
  await page.getByRole('button', { name: action, exact: true }).click();
  await expect(async () => {
    await page.getByRole('button', { name: confirm, exact: true }).click({ timeout: 500 });
    await expect(page.getByRole('dialog')).toBeHidden({ timeout: 500 });
  }).toPass();
}
