import { randomInt } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { createGame, listClubs, type CreateGameRequest } from '../src/lib/api';
import { actAs, createUser, type Credentials } from './users';

// The player lives in the district of this club, so its games are within the feed's reach.
export const DISTRICT = 'Лозенец';
export const CLUB = 'СОК УМБАЛ Лозенец';
const MINUTE = 60_000;
// The database keeps old games, so new ones start soon: near the top of the list, and gone soon.
const EARLIEST_START_MINUTES = 2;
const LATEST_START_MINUTES = 8;
const GAME_MINUTES = 60;
const PRESS_TIMEOUT = 1000;
// Short, so that going through many pages stays within the test's time.
const RETRY_WAIT = 100;
// Far enough ahead that a game does not start while its test runs.
const UPCOMING_DELAY = 3 * 60 * MINUTE;

export const soon = () =>
  Date.now() + randomInt(EARLIEST_START_MINUTES, LATEST_START_MINUTES) * MINUTE;

type GameOptions = Partial<Pick<CreateGameRequest, 'format' | 'note'>> & {
  startsAt?: number;
  level?: number;
  authorName?: string;
  /** Posts the game as this player, who exists already. */
  author?: Credentials;
  groupId?: number;
};

/** Another player posts a game, singles unless asked otherwise. */
export async function postGame(baseUrl: string, options: GameOptions = {}) {
  const { startsAt = soon(), level = 3.5, format = 'SINGLES', note, authorName, groupId } = options;
  const author = options.author ?? (await createUser(baseUrl, { name: authorName }));
  await actAs(baseUrl, author);
  const club = (await listClubs()).find((one) => one.name === CLUB);
  const game = await createGame({
    clubId: club!.id,
    format,
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(startsAt + GAME_MINUTES * MINUTE).toISOString(),
    levelMin: level,
    levelMax: level,
    note,
    groupId,
  });
  return { id: game.id, shareCode: game.shareCode, author };
}

/** A game for tests that need it still to come at their end, with its start as text. */
export async function postUpcomingGame(baseUrl: string, format: GameOptions['format'] = 'SINGLES') {
  const startsAt = Date.now() + UPCOMING_DELAY;
  const game = await postGame(baseUrl, { startsAt, format });
  return { ...game, startsAt: new Date(startsAt).toISOString() };
}

export async function logIn(page: Page, { email, password }: Credentials) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Games', level: 1 })).toBeVisible();
}

/** Chooses the club of these tests in the post form. */
export async function pickClub(page: Page) {
  await page.getByRole('button', { name: /^Club/ }).click();
  await page.getByRole('searchbox').fill(CLUB);
  await page.getByRole('dialog').getByText(CLUB, { exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

/** A new player near the games posted here, on the Games screen. */
export async function openFeed(page: Page, baseUrl: string) {
  await logIn(page, await createUser(baseUrl, { district: DISTRICT }));
}

export const rowOf = (page: Page, id: number) =>
  page.getByRole('listitem').filter({ has: page.locator(`a[href="/games/${id}"]`) });

/*
 * Loads pages until the game is listed. Other tests fill games while this one pages through them,
 * which can move a game past a page break, so at the end of the list it is read again.
 */
export async function findRow(page: Page, id: number) {
  const row = rowOf(page, id);
  const more = page.getByRole('button', { name: 'Load more' });
  await expect(async () => {
    await expect(page.getByRole('listitem').first()).toBeVisible();
    if (await row.isVisible()) return;
    // The list may load by itself and take the button away, and then the press is tried again.
    if (await more.isVisible()) await more.click({ timeout: PRESS_TIMEOUT });
    else await page.reload();
    await expect(row).toBeVisible({ timeout: RETRY_WAIT });
  }).toPass({ intervals: [RETRY_WAIT] });
  return row;
}

/** How far the page, or the sheet open on it, sticks out sideways, at normal and double text. */
export async function expectNoOverflow(page: Page) {
  const overflow = () =>
    page.evaluate(() => {
      const root = document.querySelector('dialog[open]') ?? document.documentElement;
      return root.scrollWidth - root.clientWidth;
    });
  expect(await overflow()).toBe(0);
  const style = await page.addStyleTag({ content: 'html { font-size: 200% }' });
  expect(await overflow()).toBe(0);
  await style.evaluate((element) => (element as HTMLStyleElement).remove());
}
