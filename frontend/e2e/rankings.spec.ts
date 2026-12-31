import { expect, test, type Page } from '@playwright/test';
import { logIn } from './feed';
import { seedRanked } from './ranked';
import { createUser } from './users';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const chip = (page: Page, name: RegExp) => page.getByRole('button', { name });

test('the filter stays in the address over tabs and a reload', async ({ page, baseURL }) => {
  await logIn(page, await createUser(baseURL!));
  await page.getByRole('link', { name: 'Rankings', exact: true }).click();
  await chip(page, /All ages/).click();
  await page.getByRole('dialog').getByText('45+', { exact: true }).click();
  await expect(page).toHaveURL('/rankings?age=45');

  await tab(page, 'District').click();
  await expect(page).toHaveURL('/rankings?scope=district&age=45');
  await tab(page, 'City').click();
  await expect(page).toHaveURL('/rankings?age=45');
  await page.reload();

  await expect(chip(page, /45\+/)).toBeVisible();
  await expect(tab(page, 'City')).toHaveAttribute('aria-selected', 'true');
});

test('a new player is told when they will be ranked', async ({ page, baseURL }) => {
  await seedRanked(baseURL!);
  await logIn(page, await createUser(baseURL!));

  await page.goto('/rankings');

  await expect(page.getByText('Ranked after 3 singles matches.')).toBeVisible();
});

test('the own row stays in sight above the tab bar', async ({ page, baseURL }) => {
  await logIn(page, await createUser(baseURL!));
  // A full page of others, which the test database can't promise.
  const others = Array.from({ length: 20 }, (_, index) => ({
    position: index + 1,
    userId: -1 - index,
    displayName: `Player ${index + 1}`,
    rating: 1900 - index,
  }));
  const me = { position: 37, userId: 0, displayName: 'Me', rating: 1642 };
  await page.route('**/api/rankings?*', (route) =>
    route.fulfill({ json: { entries: others, me, page: 0, size: 20 } }),
  );

  await page.goto('/rankings');

  const own = page.getByRole('listitem').filter({ hasText: '1642' });
  await expect(own).toBeInViewport({ ratio: 1 });
  const row = (await own.boundingBox())!;
  const bar = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
  // The bar floats, so the row stops just short of it and never goes behind it.
  const gap = bar.y - (row.y + row.height);
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThanOrEqual(10);
});
