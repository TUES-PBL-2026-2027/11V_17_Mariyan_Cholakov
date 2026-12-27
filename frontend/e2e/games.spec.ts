import { randomInt } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { createGame, listClubs } from '../src/lib/api';
import { actAs, createUser } from './users';

// The player lives in the district of this club, so its games are within the feed's reach.
const DISTRICT = 'Лозенец';
const CLUB = 'СОК УМБАЛ Лозенец';
const MINUTE = 60_000;
// The database keeps old games, so new ones start soon: near the top of the list, and gone soon.
const EARLIEST_START_MINUTES = 2;
const LATEST_START_MINUTES = 8;
const GAME_MINUTES = 60;
const PRESS_TIMEOUT = 1000;
// Short, so that going through many pages stays within the test's time.
const RETRY_WAIT = 100;

const soon = () => Date.now() + randomInt(EARLIEST_START_MINUTES, LATEST_START_MINUTES) * MINUTE;

/** Another player posts a singles game, and its id is returned. */
async function postGame(baseUrl: string, startsAt: number, level = 3.5) {
  await actAs(baseUrl, await createUser(baseUrl));
  const club = (await listClubs()).find((one) => one.name === CLUB);
  const game = await createGame({
    clubId: club!.id,
    format: 'SINGLES',
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(startsAt + GAME_MINUTES * MINUTE).toISOString(),
    levelMin: level,
    levelMax: level,
  });
  return game.id;
}

async function openFeed(page: Page, baseUrl: string) {
  const user = await createUser(baseUrl, { district: DISTRICT });
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Games', level: 1 })).toBeVisible();
}

const rowOf = (page: Page, id: number) =>
  page.getByRole('listitem').filter({ has: page.locator(`a[href="/games/${id}"]`) });

/*
 * Loads pages until the game is listed. Other tests fill games while this one pages through them,
 * which can move a game past a page break, so at the end of the list it is read again.
 */
async function findRow(page: Page, id: number) {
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

test('a game posted by another player is found and joined', async ({ page, baseURL }) => {
  const id = await postGame(baseURL!, soon());
  await openFeed(page, baseURL!);
  const row = await findRow(page, id);

  await row.getByRole('button', { name: `Join ${CLUB}` }).click();

  await expect(row.getByText("You're in")).toBeFocused();
  await expect(row.getByRole('button')).toHaveCount(0);
});

test('a second game at the same time is refused with the reason', async ({ page, baseURL }) => {
  const startsAt = soon();
  const first = await postGame(baseURL!, startsAt);
  const second = await postGame(baseURL!, startsAt);
  await openFeed(page, baseURL!);
  await findRow(page, first);
  await rowOf(page, first).getByRole('button').click();
  await expect(rowOf(page, first).getByText("You're in")).toBeVisible();
  await findRow(page, second);

  await rowOf(page, second).getByRole('button').click();

  await expect(rowOf(page, second).getByRole('alert')).toHaveText(
    'You already have a game at that time.',
  );
  await expect(rowOf(page, second).getByRole('button')).toBeEnabled();
});

test('a level filter hides other levels and survives a reload', async ({ page, baseURL }) => {
  const startsAt = soon();
  // Posted first, so it would be listed above the other one if the filter let it through.
  const beginners = await postGame(baseURL!, startsAt, 2.5);
  const solid = await postGame(baseURL!, startsAt, 4);
  await openFeed(page, baseURL!);
  await findRow(page, beginners);

  await page.getByRole('button', { name: 'Level' }).click();
  await page.getByRole('dialog').getByLabel('From').selectOption('3.5');
  await page.getByRole('dialog').getByLabel('To').selectOption('4.5');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page).toHaveURL('/games?levelMin=3.5&levelMax=4.5');
  await page.reload();

  await findRow(page, solid);
  await expect(rowOf(page, beginners)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Level: 3.5–4.5' })).toBeVisible();
});

test('the games and the filter sheets do not overflow sideways at 320px', async ({
  page,
  baseURL,
}) => {
  const id = await postGame(baseURL!, soon());
  await page.setViewportSize({ width: 320, height: 568 });
  await openFeed(page, baseURL!);
  // A joined row has the widest ending.
  const row = await findRow(page, id);
  await row.getByRole('button').click();
  await expect(row.getByText("You're in")).toBeVisible();
  // The chips scroll inside their own strip, so the document is what must not.
  const overflow = () =>
    page.evaluate(() => {
      const dialog = document.querySelector('dialog[open]');
      const root = dialog ?? document.documentElement;
      return root.scrollWidth - root.clientWidth;
    });
  const check = async () => {
    expect(await overflow()).toBe(0);
    const style = await page.addStyleTag({ content: 'html { font-size: 200% }' });
    expect(await overflow()).toBe(0);
    await style.evaluate((element) => (element as HTMLStyleElement).remove());
  };

  await check();
  for (const chip of ['Level', 'Any time', 'Reliability']) {
    await page.getByRole('button', { name: chip }).click();
    await check();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: chip })).toBeFocused();
  }
});
