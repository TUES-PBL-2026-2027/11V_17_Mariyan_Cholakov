import { expect, test, type Locator, type Page } from '@playwright/test';
import { enterGameResult, getMatch, type SetScore } from '../src/lib/api';
import { answer, signedIn } from './dispute-steps';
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
  return { id, path: `/matches/${id}`, sender, other };
}

/** A double tap on the way in, which must send nothing from the next screen. */
async function openDispute(page: Page) {
  const spot = await middle(page.getByRole('link', { name: 'Dispute score' }));
  await page.mouse.click(...spot);
  await page.mouse.click(...spot);
  await expect(title(page, 'Dispute this score?')).toBeVisible();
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

/** Takes "Not yet" once the question takes an answer at all. */
async function shut(page: Page) {
  await expect(async () => {
    await button(page, 'Not yet').click({ timeout: 500 });
    await expect(sheet(page)).toBeHidden({ timeout: 100 });
  }).toPass();
}

/**
 * Presses an answer and the same spot again, as a double tap would, and shuts the question. The
 * second press must answer nothing.
 */
async function askTwice(page: Page, action: string, answered: string[]) {
  const spot = await middle(button(page, action));
  await page.mouse.click(...spot);
  await page.mouse.click(...spot);
  await expect(sheet(page)).toBeVisible();
  // Long enough for a request to have left, short enough to be inside no wait of the app's.
  await page.waitForTimeout(REQUEST_WAIT_MS);
  expect(answered, `after a double tap on ${action}`).toEqual([]);
  await shut(page);
}

/** The sender's match, disputed by the other player with their own score. */
async function disputed(page: Page, baseUrl: string) {
  const match = await groupMatch(baseUrl);
  await logIn(page, match.other);
  await page.goto(match.path);
  await openDispute(page);
  await expect(rows(page)).toHaveText(['Player123', 'VYou465', 'BBobi637']);
  await correct(page, 'Bobi');
  await expect(page.getByText(/^Bobi has 48 hours to accept or reject your score/)).toBeVisible();
  await button(page, 'Send dispute').click();
  await expect(title(page, 'Score disputed')).toBeVisible();
  return match;
}

test('the other side accepts the proposed score', async ({ page, browser, baseURL }) => {
  const match = await disputed(page, baseURL!);
  await expect(page.getByText('Waiting for Bobi')).toBeVisible();
  await expect(page.getByText(/^Only Bobi can accept or reject the new score/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Accept|Reject)/ })).toHaveCount(0);
  const waiting = await statusOf(baseURL!, match.other, match.id);
  expect(waiting.dispute?.proposedSets).toEqual(PROPOSED);
  expect(waiting.canAnswerDispute).toBe(false);
  // The match is in the history once, so going back leaves it.
  await page.goBack();
  await expect(page).not.toHaveURL(/matches/);

  const sender = await signedIn(browser, baseURL!, match.sender);
  await sender.goto(match.path);
  await expect(title(sender, 'Answer a dispute')).toBeVisible();
  const theirs = sender.locator('section').filter({ hasText: 'Vera says' });
  await expect(theirs).toContainText(/6\u2060?–\u2060?4.+2\u2060?–\u2060?6.+5\u2060?–\u2060?7/);
  await expect(theirs).toContainText('Vera wins 2');
  const answered: string[] = [];
  sender.on('request', (request) => {
    if (/\/dispute\/(accept|reject)$/.test(request.url())) answered.push(request.url());
  });
  for (const action of ["Accept Vera's score", "Reject Vera's score"]) {
    await askTwice(sender, action, answered);
  }
  expect((await statusOf(baseURL!, match.sender, match.id)).status).toBe('DISPUTED');

  await answer(sender, "Accept Vera's score", 'Accept this score');

  await expect(title(sender, 'Score confirmed')).toBeVisible();
  await expect(rows(sender)).toHaveText(['Player123', 'You625', 'Vera467']);
  await page.goto(match.path);
  await expect(rows(page)).toHaveText(['Player123', 'You467', 'Bobi625']);
  await expect(page.getByText('The score was corrected after a dispute.')).toBeVisible();
  await sender.context().close();
});

test('the other side rejects the proposed score', async ({ page, browser, baseURL }) => {
  const match = await disputed(page, baseURL!);
  const sender = await signedIn(browser, baseURL!, match.sender);
  await sender.goto(match.path);
  await button(sender, "Reject Vera's score").click();
  await expect(sheet(sender)).toContainText('without an agreed score');

  await shut(sender);
  await answer(sender, "Reject Vera's score", 'Reject this score');

  const voided = "The players didn't agree on a score, so the match doesn't count.";
  for (const screen of [sender, page]) {
    if (screen === page) await page.reload();
    await expect(title(screen, 'Match not counted')).toBeVisible();
    await expect(screen.getByText(voided)).toBeVisible();
    await expect(screen.getByText(/wins/)).toHaveCount(0);
  }
  expect((await statusOf(baseURL!, match.sender, match.id)).status).toBe('VOIDED');
  await sender.context().close();
});

test('a match not played is voided at once', async ({ page, baseURL }) => {
  const game = await playedGame(baseURL!, ['Stefan K']);
  await actAs(baseURL!, game.players[0]!);
  const { id } = await enterGameResult(game.id, { sets: SENT });
  await logIn(page, game.players[1]!);
  await page.goto(`/matches/${id}`);
  await openDispute(page);
  const radio = page.getByRole('radio', { name: "We didn't play" });
  await radio.check();
  await radio.press('Enter');
  await page.waitForTimeout(REQUEST_WAIT_MS);
  expect((await statusOf(baseURL!, game.players[1]!, id)).status).toBe('AWAITING_CONFIRMATION');
  await expect(page.getByText("The match won't count and nobody's rating changes.")).toBeVisible();

  await button(page, 'Void the match').click();

  await expect(page).toHaveURL(`/matches/${id}`);
  await expect(title(page, 'Match not counted')).toBeVisible();
  await expect(
    page.getByText("You said the match wasn't played, so it doesn't count."),
  ).toBeVisible();
});

test('disputing and answering fit a narrow screen with long names', async ({
  page,
  browser,
  baseURL,
}) => {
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

  const sender = await signedIn(browser, baseURL!, match.sender);
  await sender.setViewportSize(NARROW);
  await sender.goto(match.path);
  await expect(title(sender, 'Answer a dispute')).toBeVisible();
  await expectNoOverflow(sender);
  await sender.getByRole('button', { name: /^Reject/ }).click();
  await expect(sheet(sender)).toBeVisible();
  await expectNoOverflow(sender);
  await sender.context().close();
});
