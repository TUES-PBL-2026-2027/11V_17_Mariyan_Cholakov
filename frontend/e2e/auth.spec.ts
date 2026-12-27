import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { createUser } from './users';

interface Credentials {
  email: string;
  password: string;
}

async function logIn(page: Page, { email, password }: Credentials) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

async function expectGames(page: Page) {
  await expect(page.getByRole('heading', { name: 'Games', level: 1 })).toBeVisible();
}

test('registering leads to onboarding', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Name').fill('E2E player');
  // The build had no client id, so nothing is loaded from Google.
  await expect(page.locator('script[src*="accounts.google.com"]')).toHaveCount(0);
  await page.getByLabel('Email').fill(`e2e-${randomUUID()}@example.com`);
  await page.getByLabel('Password').fill(randomUUID());

  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL('/onboarding?next=%2Fgames');
  await expect(page.getByRole('heading', { name: 'Where do you play?' })).toBeVisible();
});

test('a wrong password shows the error and the right one opens Games', async ({
  page,
  baseURL,
}) => {
  const user = await createUser(baseURL!);
  await page.goto('/login');
  await logIn(page, { ...user, password: 'not-the-password' });
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Wrong email or password.');

  await logIn(page, user);

  await expectGames(page);
});

test('a protected page leads to log in and back, and the session survives', async ({
  page,
  baseURL,
}) => {
  const user = await createUser(baseURL!);
  await page.goto('/games?level=4');
  await expect(page).toHaveURL('/login?next=%2Fgames%3Flevel%3D4');

  await logIn(page, user);

  await expect(page).toHaveURL('/games?level=4');
  await page.reload();
  await expectGames(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
});

test('a token the server refuses leads to log in and back', async ({ page, baseURL }) => {
  const user = await createUser(baseURL!);
  await page.goto('/login');
  await page.evaluate(() => localStorage.setItem('deuce.token', 'garbage'));

  await page.goto('/games');

  await expect(page).toHaveURL('/login?next=%2Fgames');
  await logIn(page, user);
  await expectGames(page);
});

test('a next that leaves the site ends on Games', async ({ page, baseURL }) => {
  const user = await createUser(baseURL!);
  await page.goto('/login?next=//evil.example');

  await logIn(page, user);

  await expect(page).toHaveURL('/games');
});

for (const path of ['/', '/login', '/register']) {
  test(`nothing on ${path} overflows sideways at 320px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(path);

    const overflow = await page.evaluate(() => {
      const main = document.querySelector('main')!;
      // The screen clips its photo, so its content is measured, not only the document.
      const tooWide = [...main.querySelectorAll('a, button, input, h1, p, section')].filter(
        (element) => element.getBoundingClientRect().right > main.clientWidth,
      );
      // A screen that only hides what sticks out can still be scrolled by focusing a field.
      main.scrollLeft = main.clientWidth;
      return tooWide.length + main.scrollLeft + document.documentElement.scrollWidth - innerWidth;
    });

    expect(overflow).toBe(0);
  });
}
