import { expect, test, type Page } from '@playwright/test';
import { enterGameResult, joinGame } from '../src/lib/api';
import { CLUB, expectNoOverflow, logIn, postGame } from './feed';
import { startGameEarlier } from './test-db';
import { actAs, createUser } from './users';

const NARROW = { width: 320, height: 568 };
const SIX_FOUR = {
  games1: 6,
  games2: 4,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
};

const panel = (page: Page) => page.getByRole('tabpanel');
const rowTo = (page: Page, href: string) => panel(page).locator(`a[href="${href}"]`);
const todos = (page: Page) => page.getByRole('region', { name: 'Waiting for you' });

test('a game moves from upcoming to played, and its score from one player to the other', async ({
  page,
  baseURL,
}) => {
  // Posted to start in minutes, so that moving it back leaves it ended.
  const game = await postGame(baseURL!);
  const joiner = await createUser(baseURL!, { name: 'Stefan K' });
  await actAs(baseURL!, joiner);
  await joinGame(game.id);
  await page.setViewportSize(NARROW);
  await logIn(page, joiner);

  await page.goto('/me');
  await page.getByRole('link', { name: 'My games' }).click();

  await expect(rowTo(page, `/games/${game.id}`)).toContainText(CLUB);
  await expect(todos(page)).toHaveCount(0);
  await expectNoOverflow(page);

  await startGameEarlier(game.id);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'No upcoming games' })).toBeVisible();
  await expect(todos(page)).toContainText('Score to enter');
  await page.getByRole('tab', { name: 'Played' }).click();
  await expect(page).toHaveURL('/me/games?tab=played');
  await expect(rowTo(page, `/games/${game.id}/score`)).toContainText('Enter score');
  await expectNoOverflow(page);

  await actAs(baseURL!, game.author);
  const { id } = await enterGameResult(game.id, { sets: [SIX_FOUR] });
  await page.reload();

  // Waited for first: until it is there, the other to-do would be missing whatever the case.
  await expect(todos(page)).toContainText('Score to confirm');
  await expect(todos(page)).not.toContainText('Score to enter');
  await expect(todos(page).getByRole('link', { name: /^Confirm, vs E2E player/ })).toHaveAttribute(
    'href',
    `/matches/${id}`,
  );
  await expect(rowTo(page, `/matches/${id}`)).toContainText('See score');
  await expectNoOverflow(page);
});
