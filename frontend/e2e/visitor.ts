import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import { DISTRICT } from './feed';
import type { Credentials } from './users';

/* What someone who opens a shared link does, and what a chat app reads from one. */

export const PREVIEW_TAGS = ['og:title', 'og:description', 'og:image', 'twitter:image'];

export async function headOf(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  const html = await response.text();
  return html.slice(0, html.indexOf('</head>'));
}

export const tags = (head: string, name: string) =>
  [...head.matchAll(new RegExp(`(?:name|property)="${name}" content="([^"]*)"`, 'g'))].map(
    (found) => found[1]!,
  );

export const tag = (head: string, name: string) => tags(head, name)[0];

export async function fillRegistration(page: Page) {
  await page.getByLabel('Name').fill('E2E player');
  await page.getByLabel('Email').fill(`e2e-${randomUUID()}@example.com`);
  await page.getByLabel('Password').fill(randomUUID());
  await page.getByRole('button', { name: 'Create account' }).click();
}

export async function finishOnboarding(page: Page) {
  await page.getByRole('radio', { name: DISTRICT }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('radio', { name: /Intermediate/ }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Year of birth').selectOption('1990');
  await page.getByRole('button', { name: 'Finish' }).click();
}

/** Fills in the log-in form already on the screen. */
export async function submitLogin(page: Page, { email, password }: Credentials) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}
