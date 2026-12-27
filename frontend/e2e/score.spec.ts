import { expect, test, type Page } from '@playwright/test';
import { enterGameResult, joinGame, type GameFormat } from '../src/lib/api';
import { expectNoOverflow, logIn, postGame } from './feed';
import { startGameEarlier } from './test-db';
import { actAs, createUser, type Credentials } from './users';

const NARROW = { width: 320, height: 568 };
const MATCH_PAGE = /\/matches\/\d+$/;

/** A game that has started, with every place taken. The first player posted it. */
async function playedGame(baseUrl: string, names: string[], format: GameFormat = 'SINGLES') {
  const { id, author } = await postGame(baseUrl, { format });
  const players: Credentials[] = [author];
  for (const name of names) {
    const player = await createUser(baseUrl, { name });
    await actAs(baseUrl, player);
    await joinGame(id);
    players.push(player);
  }
  await startGameEarlier(id);
  return { id, players, path: `/games/${id}/score` };
}

const singles = (baseUrl: string, name = 'Stefan K') => playedGame(baseUrl, [name]);

const key = (page: Page, digit: number) =>
  page
    .getByRole('group', { name: /· Set \d$/ })
    .getByRole('button', { name: String(digit), exact: true });

async function tap(page: Page, ...digits: number[]) {
  for (const digit of digits) await key(page, digit).click();
}

const send = (page: Page) => page.getByRole('button', { name: /^Send to/ });
const rows = (page: Page) => page.getByRole('table').getByRole('row');

/** 6–4 6–7(5) and a match tiebreak won 10–8. */
async function enterThreeSets(page: Page) {
  await tap(page, 6, 4, 6, 7);
  await page.getByLabel('Your tiebreak points, set 2').fill('5');
  await page.getByRole('button', { name: /match tiebreak \(to 10\)/ }).click();
  await page.getByRole('button', { name: 'You', exact: true }).click();
  await page.getByLabel('Points of Stefan K in the match tiebreak').fill('8');
}

test('a score entered from the game page is on the match page, flipped for the opponent', async ({
  page,
  browser,
  baseURL,
}) => {
  const game = await singles(baseURL!);
  await logIn(page, game.players[0]!);
  await page.goto(`/games/${game.id}`);
  await page.getByRole('link', { name: 'Enter score' }).click();
  await enterThreeSets(page);

  await send(page).click();

  await expect(page).toHaveURL(MATCH_PAGE);
  await expect(rows(page)).toHaveText(['Player12TB', 'You66tiebreak (5)10', 'Stefan K478']);
  await expect(page.getByText('You win 2–1')).toBeVisible();
  await expect(page.getByText(/^Sent to Stefan K for an answer/)).toBeVisible();
  const match = page.url();
  // Back skips the form, and the game page knows about the score.
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(`/games/${game.id}`);
  await expect(page.getByRole('link', { name: 'See the score' })).toBeVisible();

  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await logIn(other, game.players[1]!);
  await other.goto(match);
  await expect(rows(other)).toHaveText(['Player12TB', 'You478', 'E2E player66tiebreak (5)10']);
  await expect(other.getByText(/sent this score\. It counts on/)).toBeVisible();
  await context.close();
});

test('no key moves under the finger as the score fills in', async ({ page, baseURL }) => {
  const game = await singles(baseURL!);
  await logIn(page, game.players[0]!);
  for (const viewport of [page.viewportSize()!, NARROW]) {
    await page.setViewportSize(viewport);
    await page.goto(game.path);
    await expect(page.getByRole('table')).toBeVisible();
    // Where a key stands on the page, however far that is scrolled.
    const place = () =>
      key(page, 0).evaluate((element) => {
        const { x, y } = element.getBoundingClientRect();
        return { x, y: y + window.scrollY };
      });
    const before = await place();
    // 7–6 brings a field, split sets a third column and a chip, the last set the line on who wins.
    for (const digits of [
      [7, 6],
      [3, 6],
      [6, 2],
    ]) {
      await tap(page, ...digits);
      expect(await place()).toEqual(before);
    }
    await expect(page.getByText('You win 2–1')).toBeVisible();
  }
});

test('a refused score shows why and keeps the numbers', async ({ page, baseURL }) => {
  const game = await singles(baseURL!);
  await logIn(page, game.players[0]!);
  await page.goto(game.path);
  await tap(page, 6, 5);

  await send(page).click();

  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    '6-5 is not a possible set score.',
  );
  const refused = page.getByRole('button', { name: 'You, set 1, 6 games' });
  await expect(refused).toHaveAttribute('data-refused', 'true');
  await page.getByRole('button', { name: 'Stefan K, set 1, 5 games' }).click();
  await tap(page, 4);
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
  await send(page).click();
  await expect(page).toHaveURL(MATCH_PAGE);
});

test('a score the other player sent first is led to', async ({ page, baseURL }) => {
  const game = await singles(baseURL!);
  await logIn(page, game.players[0]!);
  await page.goto(game.path);
  await tap(page, 6, 4);
  await actAs(baseURL!, game.players[1]!);
  const games = { games1: 6, games2: 1, tiebreak1: null, tiebreak2: null, matchTiebreak: false };
  const theirs = await enterGameResult(game.id, { sets: [games] });

  await send(page).click();

  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Another player already sent a score for this game.',
  );
  await page.getByRole('link', { name: 'See their score' }).click();
  await expect(page).toHaveURL(`/matches/${theirs.id}`);
  // Opening the form again leads to the same place.
  await page.goto(game.path);
  await expect(page).toHaveURL(`/matches/${theirs.id}`);
});

test('a doubles score names both pairs', async ({ page, baseURL }) => {
  const game = await playedGame(baseURL!, ['Vera', 'Gosho', 'Ivan'], 'DOUBLES');
  await logIn(page, game.players[0]!);
  await page.goto(game.path);
  await tap(page, 6, 2);
  await send(page).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Choose who your partner was.',
  );
  await page.getByRole('radio', { name: 'Gosho' }).check();

  await page.getByRole('button', { name: 'Send to the other pair' }).click();

  await expect(page).toHaveURL(MATCH_PAGE);
  await expect(page.getByRole('rowheader', { name: 'You & Gosho' })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: /Vera/ })).toContainText('Ivan');
  await expect(page.getByText('You & Gosho win 1–0')).toBeVisible();
});

test('a score can be entered and sent with the keyboard alone', async ({ page, baseURL }) => {
  const game = await singles(baseURL!);
  await logIn(page, game.players[0]!);
  await page.goto(game.path);
  await expect(page.getByRole('table')).toBeVisible();

  await page.keyboard.type('7663');
  // Up to the first cell and into the tiebreak field, by Tab.
  await page.getByRole('button', { name: /^You, set 1/ }).focus();
  const points = page.getByLabel('Tiebreak points of Stefan K, set 1');
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(points).toBeFocused({ timeout: 100 });
  }).toPass();
  await page.keyboard.type('3');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(MATCH_PAGE);
  await expect(rows(page)).toHaveText(['Player12', 'You76', 'Stefan K6tiebreak (3)3']);
});

test('a game still to come takes no score', async ({ page, baseURL }) => {
  const { id, author } = await postGame(baseURL!);
  await logIn(page, author);

  await page.goto(`/games/${id}/score`);

  await expect(page.getByRole('heading', { name: "A score can't be entered now" })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the game' }).click();
  await expect(page).toHaveURL(`/games/${id}`);
});

test('the score screens fit a narrow screen with a long name', async ({ page, baseURL }) => {
  await page.setViewportSize(NARROW);
  const game = await singles(baseURL!, 'Borislavova'.repeat(5));
  await logIn(page, game.players[0]!);
  await page.goto(game.path);
  await tap(page, 7, 6, 3, 6);
  await page.getByRole('button', { name: /match tiebreak \(to 10\)/ }).click();
  await expectNoOverflow(page);

  await page.getByRole('button', { name: /match tiebreak \(to 10\)/ }).click();
  await tap(page, 6, 2);
  await page.getByLabel(/iebreak points.*set 1/).fill('5');
  await expectNoOverflow(page);
  await send(page).click();
  await expect(page).toHaveURL(MATCH_PAGE);
  await expect(page.getByRole('table')).toBeVisible();
  await expectNoOverflow(page);
});
