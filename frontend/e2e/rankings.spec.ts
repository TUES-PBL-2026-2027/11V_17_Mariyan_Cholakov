import { expect, test, type Page } from '@playwright/test';
import { addPastResult, confirmMatch } from '../src/lib/api';
import { logIn } from './feed';
import { seedGroup } from './group';
import { actAs, createUser } from './users';

const DAY_MS = 24 * 60 * 60 * 1000;
// What it takes to be ranked.
const MATCHES = 3;
const SIX_FOUR = {
  games1: 6,
  games2: 4,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
};

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const chip = (page: Page, name: RegExp) => page.getByRole('button', { name });

/** Two ranked players, so that the city's leaderboard is not empty on a new database. */
async function seedRanked(baseUrl: string) {
  const names = { name: 'E2E ranked', admin: 'Ana Admin', members: ['Bobi', 'Vera'] };
  const group = await seedGroup(baseUrl, names);
  const [first, second] = group.ids;
  for (let count = 0; count < MATCHES; count += 1) {
    await actAs(baseUrl, group.admin);
    const playedAt = new Date(Date.now() - DAY_MS).toISOString();
    const sides = { side1: [first!], side2: [second!] };
    const result = { format: 'SINGLES' as const, playedAt, ...sides, sets: [SIX_FOUR] };
    const { id } = await addPastResult(group.id, result);
    await actAs(baseUrl, group.members[1]!);
    await confirmMatch(id);
  }
}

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

  await expect(page.getByText("You'll appear here after 3 rated singles matches.")).toBeVisible();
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
  expect(Math.abs(row.y + row.height - bar.y)).toBeLessThanOrEqual(1);
});
