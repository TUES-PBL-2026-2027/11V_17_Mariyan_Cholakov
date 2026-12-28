import { expect, test } from '@playwright/test';
import { expectNoOverflow, logIn } from './feed';
import { seedRanked } from './ranked';
import { createUser } from './users';

const NARROW = { width: 320, height: 568 };

test('a new player sees how far they are from a rank', async ({ page, baseURL }) => {
  await page.setViewportSize(NARROW);
  await logIn(page, await createUser(baseURL!));

  await page.goto('/me');

  await expect(page.getByRole('img', { name: '0 of 3 rated matches' })).toBeVisible();
  await expect(page.getByText(/Provisional$/)).toBeVisible();
  await expect(page.getByText(/in Sofia/)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'No matches yet' })).toBeVisible();
  await expectNoOverflow(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expectNoOverflow(page);
});

test('three confirmed results bring a rank, a ring and a place in the group', async ({
  page,
  baseURL,
}) => {
  const group = await seedRanked(baseURL!);
  await logIn(page, group.members[1]!);

  // Ratings move just after a confirmation, not within it.
  await expect(async () => {
    await page.goto('/me');
    await expect(page.getByText(/#\d+ in Sofia$/)).toBeVisible({ timeout: 2000 });
  }).toPass();

  await expect(
    page.getByRole('img', { name: /percent of the way to NTRP|^Top level/ }),
  ).toBeVisible();
  const recent = page.locator('section').filter({ hasText: 'Recent matches' });
  await expect(recent.getByRole('listitem')).toHaveCount(3);

  await page.goto(`/rankings?scope=group&group=${group.id}`);
  const rows = page.getByRole('tabpanel').getByRole('listitem');
  await expect(rows.filter({ hasText: 'Bobi' })).toBeVisible();
  await expect(rows.filter({ hasText: 'You' })).toBeVisible();
});
