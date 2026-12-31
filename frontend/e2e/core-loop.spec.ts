import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { addDays, dayOf } from '../src/lib/sofia-time';
import { findRow, pickClub } from './feed';
import { startGameEarlier } from './test-db';
import { finishOnboarding } from './visitor';

// A player is ranked after three rated singles matches, so the game needs two more beside it.
const EARLIER_DAYS = [1, 2];

async function newPage(browser: Browser) {
  return (await browser.newContext()).newPage();
}

async function register(page: Page, name: string) {
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(`e2e-${randomUUID()}@example.com`);
  await page.getByLabel('Password').fill(randomUUID());
  await page.getByRole('button', { name: 'Create account' }).click();
}

const gamesNav = (page: Page) => page.getByRole('link', { name: 'Games', exact: true });
const joinGroupButton = (page: Page) => page.getByRole('button', { name: 'Join the group' });

async function createGroup(page: Page, name: string) {
  await page.getByRole('link', { name: 'Groups', exact: true }).click();
  await page.getByRole('link', { name: 'New group' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Create group' }).click();
  const link = await page.getByText(/localhost:\d+\/j\/[A-Za-z0-9]+/).innerText();
  await page.getByRole('link', { name: 'Open the group' }).click();
  await expect(page).toHaveURL(/\/groups\/\d+$/);
  return { path: new URL(page.url()).pathname, invite: link.slice(link.indexOf('/j/')) };
}

async function signUpByInvite(page: Page, invite: string, name: string) {
  await page.goto(invite);
  await page.getByRole('link', { name: 'Join the group' }).click();
  await register(page, name);
  await joinGroupButton(page).click();
  await finishOnboarding(page);
}

/** Posts a singles game at one of the earliest times offered, and returns its id. */
async function postSinglesGame(page: Page) {
  await page.goto('/games');
  await page.getByRole('link', { name: 'Post', exact: true }).click();
  const when = page.getByRole('group', { name: 'When' });
  // The form opens on tomorrow's month, which on the last day of a month is not today's.
  const previous = when.getByRole('button', { name: 'Previous month' });
  if (await previous.isEnabled()) await previous.click();
  // The day's tile covers its radio, so it is chosen from the keyboard.
  await when.getByRole('radio', { disabled: false }).first().press('Space');
  await page.getByRole('button', { name: /^Start/ }).click();
  const starts = page.getByRole('dialog').getByRole('radio');
  await expect(starts.first()).toBeAttached();
  // Not the very first time, which may arrive before the other player has joined.
  await starts.nth(Math.min(1, (await starts.count()) - 1)).press('Space');
  await pickClub(page);
  await page.getByRole('button', { name: 'Post game' }).click();
  await expect(page).toHaveURL(/\/games\/\d+$/);
  return Number(page.url().split('/').pop());
}

async function openNotification(page: Page, text: string) {
  await page.goto('/games');
  await page.getByRole('link', { name: /^Notifications, \d+ new$/ }).click();
  await page
    .getByRole('region', { name: 'New' })
    .getByRole('link')
    .filter({ hasText: text })
    .click();
}

/** The game's time passes. A game posted at night is further ahead than one step back. */
async function playGame(page: Page, id: number) {
  await expect(async () => {
    await startGameEarlier(id);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Enter score' })).toBeVisible({ timeout: 2000 });
  }).toPass();
}

async function enterWin(page: Page) {
  await page.getByRole('link', { name: 'Enter score' }).click();
  const keypad = page.getByRole('group', { name: /· Set \d$/ });
  for (const games of ['6', '4']) {
    await keypad.getByRole('button', { name: games, exact: true }).click();
  }
  await page.getByRole('button', { name: /^Send to/ }).click();
  await expect(page).toHaveURL(/\/matches\/\d+$/);
}

async function confirmFromNotification(page: Page, sender: string) {
  await openNotification(page, `${sender} sent a score`);
  await page.getByRole('button', { name: 'Confirm score' }).click();
  await expect(page.getByRole('button', { name: 'Confirm score' })).toHaveCount(0);
}

/** How many points the match on the screen moved the reader's rating. */
async function ratingChange(page: Page) {
  const spoken = page.getByText(/^From \d+ to \d+/);
  await expect(spoken).toBeAttached();
  const [, before, after] = /From (\d+) to (\d+)/.exec(await spoken.innerText())!;
  return Number(after) - Number(before);
}

interface Result {
  group: string;
  winner: string;
  loser: string;
  daysAgo: number;
}

/** The winner is the group's admin, who records an earlier match between the two. */
async function addPastWin(page: Page, { group, winner, loser, daysAgo }: Result) {
  await page.goto(`${group}?tab=players`);
  await page.getByRole('link', { name: 'Add result' }).click();
  await page.getByRole('combobox', { name: 'Player 1' }).selectOption({ label: winner });
  await page.getByRole('combobox', { name: 'Player 2' }).selectOption({ label: loser });
  await page.getByLabel('Date').fill(addDays(dayOf(new Date()), -daysAgo));
  for (const [player, games] of [
    [winner, '6'],
    [loser, '4'],
  ] as const) {
    await page.getByRole('button', { name: `${player}, set 1, empty` }).click();
    await page.getByRole('button', { name: games, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Add result' }).click();
  await expect(page).toHaveURL(/\/matches\/\d+$/);
}

async function expectRanking(page: Page, group: string, names: string[]) {
  await page.goto(group);
  const rows = page.getByRole('tabpanel').getByRole('listitem');
  await expect(rows).toContainText(names);
  await expect(rows).toHaveCount(names.length);
}

test('two players go from sign-up to a change in the ranking', async ({ browser }) => {
  // Two players and three matches take longer than one screen's test.
  test.slow();
  const run = randomUUID().slice(0, 8);
  const [ana, boris] = [`Ana ${run}`, `Boris ${run}`];
  const first = await newPage(browser);
  const second = await newPage(browser);

  const group = await test.step('the first signs up and creates a group', async () => {
    await first.goto('/register');
    await register(first, ana);
    await finishOnboarding(first);
    await expect(gamesNav(first)).toBeVisible();
    return createGroup(first, `Group ${run}`);
  });

  await test.step('the second signs up and joins by the invite link', async () => {
    await signUpByInvite(second, group.invite, boris);
    await expect(second).toHaveURL(group.path);
    await expect(second.getByText('2 players')).toBeVisible();
  });

  const gameId = await test.step('the first posts a singles game', () => postSinglesGame(first));

  await test.step('the second finds it in the feed and joins', async () => {
    await second.goto('/games');
    await (await findRow(second, gameId)).getByRole('link').click();
    await second.getByRole('button', { name: 'Join game' }).click();
    await expect(second.getByRole('button', { name: 'Leave' })).toBeVisible();
  });

  await test.step('the first is told, and after the game enters the score', async () => {
    await openNotification(first, `${boris} joined your game`);
    await expect(first).toHaveURL(`/games/${gameId}`);
    await playGame(first, gameId);
    await enterWin(first);
  });

  await test.step('the second confirms, and both see their new rating', async () => {
    await confirmFromNotification(second, ana);
    expect(await ratingChange(second)).toBeLessThan(0);
    await first.reload();
    expect(await ratingChange(first)).toBeGreaterThan(0);
  });

  await test.step('after two more matches the winner is ranked above the loser', async () => {
    for (const daysAgo of EARLIER_DAYS) {
      await addPastWin(first, { group: group.path, winner: ana, loser: boris, daysAgo });
      await confirmFromNotification(second, ana);
    }
    await expectRanking(first, group.path, ['You', boris]);
    await expectRanking(second, group.path, [ana, 'You']);
  });

  await first.context().close();
  await second.context().close();
});
