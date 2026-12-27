import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  confirmMatch,
  createGroup,
  enterGameResult,
  getMe,
  getRatingHistory,
  joinGroup,
  login,
  type RatingHistory,
} from '../src/lib/api';
import { expectNoOverflow, logIn } from './feed';
import { playedGame } from './played-game';
import { actAs, createUser, type Credentials } from './users';

const NARROW = { width: 320, height: 568 };
const DAY_MS = 24 * 60 * 60 * 1000;
const SIX_FOUR = {
  games1: 6,
  games2: 4,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
};

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirm score' });

async function idOf(baseUrl: string, player: Credentials) {
  await actAs(baseUrl, player);
  return (await getMe()).id;
}

async function historyOf(baseUrl: string, player: Credentials): Promise<RatingHistory> {
  const id = await idOf(baseUrl, player);
  return getRatingHistory(id);
}

/** What the screen says about one change, from what the API says. */
function changeText(history: RatingHistory, matchId: number) {
  const entry = history.entries.find((one) => one.matchId === matchId)!;
  const before = Math.round(entry.ratingBefore);
  const after = Math.round(entry.ratingAfter);
  const change = after < before ? `−${before - after}` : `+${after - before}`;
  return `From ${before} to ${after}, ${change}`;
}

/** A singles score sent by the first player, which the second has to answer. */
async function sentScore(baseUrl: string, name = 'Stefan K', sender?: string) {
  const game = await playedGame(baseUrl, [name], 'SINGLES', sender);
  await actAs(baseUrl, game.players[0]!);
  const { id } = await enterGameResult(game.id, { sets: [SIX_FOUR] });
  const [first, second] = game.players as [Credentials, Credentials];
  return { id, path: `/matches/${id}`, sender: first, answering: second };
}

/** Presses the button, then the same spot again as a double tap would. */
async function pressTwice(page: Page, focused: Locator) {
  const address = page.url();
  const box = (await confirm(page).boundingBox())!;
  const spot = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.click(...spot);
  // Looked at before the second press, which lands on nothing and so takes focus away.
  await expect(focused).toBeFocused();
  // Asked of the page at once: a navigation may not have landed when the address is read.
  const hitsLink = await page.evaluate(
    ([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest('a')),
    spot,
  );
  expect(hitsLink).toBe(false);
  await page.mouse.click(...spot);
  await expect(page).toHaveURL(address);
  // The spot is a link's, so the second press was worth guarding against.
  const link = (await page.getByRole('link', { name: 'Find a game' }).boundingBox())!;
  expect(spot[1]).toBeGreaterThan(link.y);
  expect(spot[1]).toBeLessThan(link.y + link.height);
}

test('confirming changes both ratings, and each player reads their own', async ({
  page,
  browser,
  baseURL,
}) => {
  const match = await sentScore(baseURL!);
  const winnerBefore = (await historyOf(baseURL!, match.sender)).rating;
  const loserBefore = (await historyOf(baseURL!, match.answering)).rating;
  const context = await browser.newContext({ baseURL });
  const sender = await context.newPage();
  await logIn(sender, match.sender);
  await sender.goto(match.path);
  await expect(title(sender, 'Score')).toBeVisible();
  await expect(confirm(sender)).toHaveCount(0);
  await logIn(page, match.answering);
  await page.goto(match.path);
  await expect(title(page, 'Confirm score')).toBeVisible();

  await pressTwice(page, title(page, 'Score confirmed'));

  const winner = await historyOf(baseURL!, match.sender);
  const loser = await historyOf(baseURL!, match.answering);
  expect(winner.rating).toBeGreaterThan(winnerBefore);
  expect(loser.rating).toBeLessThan(loserBefore);
  await expect(page.getByText(changeText(loser, match.id))).toBeAttached();
  await expect(page.getByText('Ranked after 2 more rated singles matches')).toBeVisible();
  await sender.reload();
  await expect(title(sender, 'Score confirmed')).toBeVisible();
  await expect(sender.getByText(changeText(winner, match.id))).toBeAttached();
  await context.close();
});

test('confirming a score that is already confirmed says so', async ({ page, baseURL }) => {
  const match = await sentScore(baseURL!);
  await logIn(page, match.answering);
  await page.goto(match.path);
  await expect(confirm(page)).toBeVisible();
  await actAs(baseURL!, match.answering);
  await confirmMatch(match.id);

  await pressTwice(page, page.getByText('This score was already confirmed.'));

  await expect(title(page, 'Score confirmed')).toBeVisible();
  await expect(confirm(page)).toHaveCount(0);
  await expect(page.getByText('Your rating', { exact: true })).toBeVisible();
});

test('confirmed doubles leave the ratings alone', async ({ page, baseURL }) => {
  const game = await playedGame(baseURL!, ['Vera', 'Gosho', 'Ivan'], 'DOUBLES');
  const partnerId = await idOf(baseURL!, game.players[1]!);
  const before = await historyOf(baseURL!, game.players[2]!);
  await actAs(baseURL!, game.players[0]!);
  const { id } = await enterGameResult(game.id, { partnerId, sets: [SIX_FOUR] });
  await logIn(page, game.players[2]!);
  await page.goto(`/matches/${id}`);
  await expect(page.getByText(/rating/)).toHaveCount(0);

  await confirm(page).click();

  await expect(title(page, 'Score confirmed')).toBeVisible();
  await expect(page.getByText("Doubles don't change ratings.")).toBeVisible();
  await expect(page.getByText('Your rating', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Post a rematch' })).toBeVisible();
  const after = await historyOf(baseURL!, game.players[2]!);
  expect(after).toEqual(before);
});

/** A group where the admin records what two members played. */
async function adminGroup(baseUrl: string) {
  const admin = await createUser(baseUrl, { name: 'Ana Admin' });
  await actAs(baseUrl, admin);
  const group = await createGroup({ name: 'E2E past results' });
  const players: Credentials[] = [];
  const ids: number[] = [];
  for (const name of ['Bobi', 'Vera']) {
    const player = await createUser(baseUrl, { name });
    await actAs(baseUrl, player);
    await joinGroup(group.inviteCode);
    players.push(player);
    ids.push((await getMe()).id);
  }
  return { groupId: group.id, admin, players, ids };
}

type AdminGroup = Awaited<ReturnType<typeof adminGroup>>;

// The app has no screen for this yet, so the client has no call for it.
async function addPastResult(baseUrl: string, group: AdminGroup): Promise<number> {
  const { token } = await login(group.admin);
  const [first, second] = group.ids;
  const body = {
    format: 'SINGLES',
    playedAt: new Date(Date.now() - DAY_MS).toISOString(),
    side1: [first],
    side2: [second],
    sets: [SIX_FOUR],
  };
  const response = await fetch(`${baseUrl}/api/groups/${group.groupId}/past-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: number }).id;
}

test('a result the admin added is confirmed by a player, who is ranked after three', async ({
  page,
  baseURL,
}) => {
  const group = await adminGroup(baseURL!);
  const player = group.players[1]!;
  const matches: number[] = [];
  for (let count = 0; count < 3; count += 1) {
    matches.push(await addPastResult(baseURL!, group));
  }
  await actAs(baseURL!, player);
  await confirmMatch(matches[0]!);
  await confirmMatch(matches[1]!);
  await logIn(page, player);
  await page.goto(`/matches/${matches[2]}`);
  await expect(page.getByText('A group admin added this score.')).toBeVisible();

  await confirm(page).click();

  await expect(title(page, 'Score confirmed')).toBeVisible();
  await expect(page.getByText(/^Rank #\d+ in Sofia$/)).toBeVisible();
  await page.goto(`/matches/${matches[0]}`);
  await expect(page.getByText('Your rating', { exact: true })).toBeVisible();
  await expect(page.getByText(/^From \d+ to \d+/)).toBeAttached();
  await expect(page.getByText(/^Rank/)).toHaveCount(0);
});

test('confirming fits a narrow screen with long names', async ({ page, baseURL }) => {
  await page.setViewportSize(NARROW);
  const long = 'Borislavova'.repeat(5);
  const match = await sentScore(baseURL!, 'Stefan K', long);
  await logIn(page, match.answering);
  await page.goto(match.path);
  await expect(confirm(page)).toBeVisible();
  await expectNoOverflow(page);
  // At a large text size the bar scrolls with the page instead of covering it.
  const large = await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expect(confirm(page)).not.toBeInViewport();
  await confirm(page).scrollIntoViewIfNeeded();
  await expect(confirm(page)).toBeInViewport();
  await large.evaluate((element) => (element as HTMLStyleElement).remove());
  await expect(confirm(page)).toBeInViewport();

  await confirm(page).click();

  await expect(page.getByText(/^From \d+ to \d+/)).toBeAttached();
  await expectNoOverflow(page);
});
