import { expect, test, type Page } from '@playwright/test';
import { createUser } from './users';

async function signIn(page: Page, baseUrl: string) {
  const user = await createUser(baseUrl);
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Games', level: 1 })).toBeVisible();
}

const root = (page: Page) => page.locator('html');

test('a changed name, district and level are still there after a reload', async ({
  page,
  baseURL,
}) => {
  await signIn(page, baseURL!);
  await page.goto('/me');
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByLabel('Name', { exact: true }).fill('New name');
  await page.getByLabel('District').selectOption({ label: 'Средец' });
  await page.getByRole('button', { name: /^Level/ }).click();
  // A tap lands on the card, not on its radio.
  await page.getByRole('dialog').getByText('Advanced', { exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved')).toBeVisible();
  await page.reload();

  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('New name');
  await expect(page.getByLabel('District').locator('option:checked')).toHaveText('Средец');
  await expect(page.getByRole('button', { name: /^Level/ })).toContainText('Advanced');
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { name: 'New name', level: 1 })).toBeVisible();
});

test('arrow keys move through the levels and Enter picks one', async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.goto('/settings');
  const level = page.getByRole('button', { name: /^Level/ });
  await level.press('Enter');
  await expect(page.getByRole('radio', { name: /Intermediate/ })).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(level).toContainText('Skilled');
  await expect(level).toBeFocused();
});

test('dark is chosen by the player, not the device, and is there before the app runs', async ({
  page,
  baseURL,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await signIn(page, baseURL!);
  await page.goto('/settings');
  await expect(root(page)).toHaveCSS('color-scheme', 'light');
  await page.getByText('Dark', { exact: true }).click();
  const barColour = page.locator('meta[name="theme-color"]');
  await expect(barColour).toHaveAttribute('content', '#0b0c0b');
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(barColour).toHaveAttribute('content', '#0b0c0b');

  // Without the app's scripts, only the one in the head can set the theme.
  await page.route('**/_next/**/*.js', (route) => route.abort());
  await page.reload();

  await expect(root(page)).toHaveAttribute('data-theme', 'dark');
});

test('signing out leads to the welcome screen', async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.goto('/settings');

  await page.getByRole('button', { name: 'Sign out' }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: 'Get started' })).toBeVisible();
});

test('settings and me do not overflow sideways at 320px', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await signIn(page, baseURL!);
  for (const [path, landmark] of [
    ['/settings', 'Settings'],
    ['/me', 'E2E player'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: landmark, level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  }
});
