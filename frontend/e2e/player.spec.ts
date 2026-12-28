import { expect, test, type Page } from '@playwright/test';
import { addPastResult } from '../src/lib/api';
import { expectNoOverflow, logIn } from './feed';
import { seedRanked } from './ranked';
import { actAs } from './users';

const versus = (page: Page, name: string) => page.getByRole('region', { name: `You vs ${name}` });

async function expectRecord(page: Page, name: string, score: string, letter: 'W' | 'L') {
  await expect(versus(page, name).getByText(score, { exact: true })).toBeVisible();
  await expect(versus(page, name).getByRole('listitem')).toHaveCount(3);
  await expect(versus(page, name).getByText(letter, { exact: true })).toHaveCount(3);
}

test('the winner opens the rival from the group leaderboard', async ({ page, baseURL }) => {
  const group = await seedRanked(baseURL!);
  await logIn(page, group.members[0]!);
  const rival = page.getByRole('tabpanel').getByRole('link', { name: 'Vera' });

  // Ratings move just after a confirmation, not within it.
  await expect(async () => {
    await page.goto(`/rankings?scope=group&group=${group.id}`);
    await expect(rival).toBeVisible({ timeout: 2000 });
  }).toPass();
  await rival.click();

  await expect(page).toHaveURL(`/players/${group.ids[1]}`);
  await expectRecord(page, 'Vera', '3 – 0', 'W');
});

test('the loser sees it the other way, on a narrow screen', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const group = await seedRanked(baseURL!);
  await logIn(page, group.members[1]!);

  await page.goto(`/players/${group.ids[0]}`);

  await expectRecord(page, 'Bobi', '0 – 3', 'L');
  await expectNoOverflow(page);
});

test('a result nobody has confirmed does not count', async ({ page, baseURL }) => {
  const group = await seedRanked(baseURL!);
  await actAs(baseURL!, group.admin);
  const [first, second] = group.ids;
  await addPastResult(group.id, {
    format: 'SINGLES',
    playedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    side1: [second!],
    side2: [first!],
    sets: [{ games1: 6, games2: 1, tiebreak1: null, tiebreak2: null, matchTiebreak: false }],
  });
  await logIn(page, group.members[0]!);

  await page.goto(`/players/${second}`);

  await expectRecord(page, 'Vera', '3 – 0', 'W');
});

test('your own page is Me', async ({ page, baseURL }) => {
  const group = await seedRanked(baseURL!);
  await logIn(page, group.members[0]!);

  await page.goto(`/players/${group.ids[0]}`);

  await expect(page).toHaveURL('/me');
});
