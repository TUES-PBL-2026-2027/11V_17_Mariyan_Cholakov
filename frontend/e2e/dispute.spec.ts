import { expect, test, type Locator, type Page } from '@playwright/test';
import { enterGameResult, getMatch, type SetScore } from '../src/lib/api';
import { expectNoOverflow, logIn } from './feed';
import { seedGroup } from './group';
import { playedGame } from './played-game';
import { actAs, type Credentials } from './users';

const NARROW = { width: 320, height: 568 };
const REQUEST_WAIT_MS = 200;

const set = (games1: number, games2: number): SetScore => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
});
// As the sender entered it, and as the other player says it went: the same way round.
const SENT = [set(6, 4), set(3, 6), set(7, 5)];
const PROPOSED = [set(6, 4), set(2, 6), set(5, 7)];

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const rows = (page: Page) => page.getByRole('table').getByRole('row');
const sheet = (page: Page) => page.getByRole('dialog');

async function statusOf(baseUrl: string, player: Credentials, id: number) {
  await actAs(baseUrl, player);
  return getMatch(id);
}

async function middle(target: Locator) {
  const box = (await target.boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}

/** Two members of a group play, and the first sends the score. */
async function groupMatch(baseUrl: string, names = ['Bobi', 'Vera']) {
  const group = await seedGroup(baseUrl, {
    name: 'E2E disputes',
    admin: 'Ana Admin',
    members: names,
  });
  const game = await playedGame(baseUrl, [], { group });
  await actAs(baseUrl, game.players[0]!);
  const { id } = await enterGameResult(game.id, { sets: SENT });
  const [sender, other] = game.players as [Credentials, Credentials];
  return { id, path: `/matches/${id}`, group, sender, other };
}

/** Corrects the sent score on the second player's board, where their own row is on top. */
async function correct(page: Page, sender: string) {
  for (const [cell, digit] of [
    [`${sender}, set 2, 3 games`, '2'],
    ['You, set 3, 5 games', '7'],
    [`${sender}, set 3, 7 games`, '5'],
  ] as const) {
    await button(page, cell).click();
    await button(page, digit).click();
  }
}

/**
 * Presses a way of settling and the same spot again, as a double tap would, and shuts the
 * question. The second press must settle nothing.
 */
async function askTwice(page: Page, action: string, settled: string[]) {
  const spot = await middle(button(page, action));
  await page.mouse.click(...spot);
  await page.mouse.click(...spot);
  await expect(sheet(page)).toBeVisible();
  // Long enough for a request to have left, short enough to be inside no wait of the app's.
  await page.waitForTimeout(REQUEST_WAIT_MS);
  expect(settled, `after a double tap on ${action}`).toEqual([]);
  await expect(async () => {
    await button(page, 'Not yet').click({ timeout: 500 });
    await expect(sheet(page)).toBeHidden({ timeout: 100 });
  }).toPass();
}

test('an admin finds a dispute in the group and settles it with the proposed score', async ({
  page,
  browser,
  baseURL,
}) => {
  const match = await groupMatch(baseURL!);
  await logIn(page, match.other);
  await page.goto(match.path);
  // A double tap on the way in must not send anything from the next screen.
  const spot = await middle(page.getByRole('link', { name: 'Dispute score' }));
  await page.mouse.click(...spot);
  await page.mouse.click(...spot);
  await expect(title(page, 'Dispute this score?')).toBeVisible();
  await expect(rows(page)).toHaveText(['Player123', 'VYou465', 'BBobi637']);
  await correct(page, 'Bobi');

  await button(page, 'Send dispute').click();

  await expect(title(page, 'Score disputed')).toBeVisible();
  await expect(page.getByText('Waiting for an admin of E2E disputes')).toBeVisible();
  const disputed = await statusOf(baseURL!, match.other, match.id);
  expect(disputed.dispute?.proposedSets).toEqual(PROPOSED);
  // The match is in the history once, so going back leaves it.
  await page.goBack();
  await expect(page).not.toHaveURL(/matches/);
  await page.goForward();
  await expect(title(page, 'Score disputed')).toBeVisible();

  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
  const admin = await context.newPage();
  await logIn(admin, match.group.admin);
  await admin.goto(`/groups/${match.group.id}`);
  await admin.getByRole('link', { name: /Bobi vs Vera/ }).click();
  await expect(title(admin, 'Settle a dispute')).toBeVisible();
  const theirs = admin.locator('section').filter({ hasText: 'Vera says' });
  await expect(theirs).toContainText(/6\u2060?–\u2060?4.+2\u2060?–\u2060?6.+5\u2060?–\u2060?7/);
  await expect(theirs).toContainText('Vera wins 2');
  const settled: string[] = [];
  admin.on('request', (request) => {
    if (request.url().endsWith('/resolve')) settled.push(request.url());
  });
  for (const action of ["Use Vera's score", "Keep Bobi's score", 'Void the match']) {
    await askTwice(admin, action, settled);
  }
  expect((await statusOf(baseURL!, match.other, match.id)).status).toBe('DISPUTED');

  await button(admin, "Use Vera's score").click();
  await expect(async () => {
    await button(admin, 'Use this score').click({ timeout: 500 });
    await expect(sheet(admin)).toBeHidden({ timeout: 500 });
  }).toPass();

  await expect(title(admin, 'Score confirmed')).toBeVisible();
  await expect(rows(admin)).toHaveText(['Player123', 'Bobi625', 'Vera467']);
  await admin.getByRole('button', { name: 'Back' }).click();
  await expect(admin).toHaveURL(`/groups/${match.group.id}`);
  await expect(admin.getByRole('tab', { name: 'Players' })).toBeVisible();
  await expect(admin.getByText('Scores to settle')).toHaveCount(0);
  await context.close();

  await page.reload();
  await expect(rows(page)).toHaveText(['Player123', 'You467', 'Bobi625']);
  await expect(page.getByText(/used the corrected score/)).toBeVisible();
  const sender = await browser.newContext({ baseURL });
  const first = await sender.newPage();
  await logIn(first, match.sender);
  await first.goto(match.path);
  await expect(rows(first)).toHaveText(['Player123', 'You625', 'Vera467']);
  await sender.close();
});

test('without a group a disputed match is voided', async ({ page, baseURL }) => {
  const game = await playedGame(baseURL!, ['Stefan K']);
  await actAs(baseURL!, game.players[0]!);
  const { id } = await enterGameResult(game.id, { sets: SENT });
  await logIn(page, game.players[1]!);
  await page.goto(`/matches/${id}/dispute`);
  await expect(page.getByText(/nobody can settle it/)).toBeVisible();
  await page.getByRole('radio', { name: "We didn't play" }).check();

  await button(page, 'Dispute and void the match').click();

  await expect(page).toHaveURL(`/matches/${id}`);
  await expect(
    page.getByText("This score was disputed, so the match doesn't count."),
  ).toBeVisible();
});

test('disputing and settling fit a narrow screen with long names', async ({ page, baseURL }) => {
  await page.setViewportSize(NARROW);
  const long = 'Borislavova'.repeat(5);
  const match = await groupMatch(baseURL!, [long, 'Lozenets'.repeat(7)]);
  await logIn(page, match.other);
  await page.goto(`${match.path}/dispute`);
  await correct(page, long);
  await page.getByRole('textbox').fill('x'.repeat(300));
  await expectNoOverflow(page);
  await button(page, 'Send dispute').click();
  await expect(title(page, 'Score disputed')).toBeVisible();
  await expectNoOverflow(page);

  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await logIn(page, match.group.admin);
  await page.goto(`/groups/${match.group.id}`);
  await expect(page.getByText('Scores to settle')).toBeVisible();
  await expectNoOverflow(page);
  await page.goto(match.path);
  await expect(title(page, 'Settle a dispute')).toBeVisible();
  await expectNoOverflow(page);
  await page.getByRole('button', { name: 'Void the match' }).click();
  await expect(sheet(page)).toBeVisible();
  await expectNoOverflow(page);
});
