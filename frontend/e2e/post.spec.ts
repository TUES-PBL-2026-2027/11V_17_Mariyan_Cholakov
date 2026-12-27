import { expect, test, type Page } from '@playwright/test';
import { CLUB, DISTRICT, expectNoOverflow, findRow, logIn, postGame } from './feed';
import { createUser } from './users';

// The highest level alone, which keeps the games of other tests out of the filtered feed.
const FEED = '/games?date=tomorrow&levelMin=5&levelMax=5';
const LOWEST = 2.5;
const HIGHEST = 5;
const DRAG_STEPS = 8;
const GAME_PAGE = /\/games\/\d+$/;

const newPlayer = (baseUrl: string) => createUser(baseUrl, { district: DISTRICT });
const postButton = (page: Page) => page.getByRole('button', { name: 'Post game' });
const slider = (page: Page, name: string) => page.getByRole('slider', { name });
const lowest = (page: Page) => slider(page, 'Lowest level');
const highest = (page: Page) => slider(page, 'Highest level');

async function openForm(page: Page, baseUrl: string) {
  await logIn(page, await newPlayer(baseUrl));
  await page.getByRole('link', { name: 'Post', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Post a game', level: 1 })).toBeVisible();
}

async function pickClub(page: Page) {
  await page.getByRole('button', { name: /^Club/ }).click();
  await page.getByRole('searchbox').fill(CLUB);
  await page.getByRole('dialog').getByText(CLUB, { exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('a posted game has its own page and is in the feed, and Back skips the form', async ({
  page,
  browser,
  baseURL,
}) => {
  await openForm(page, baseURL!);
  await pickClub(page);
  await highest(page).press('End');
  await lowest(page).press('End');
  const chosen = (label: string) => page.getByLabel(label).locator('option:checked').innerText();
  const [from, to] = [await chosen('From'), await chosen('To')];

  await postButton(page).click();

  await expect(page).toHaveURL(GAME_PAGE);
  const id = Number(page.url().split('/').pop());
  await expect(page.getByRole('heading', { level: 1 })).toContainText(from);
  await expect(page.getByText(`${from} to ${to}`)).toBeVisible();
  await expect(page.getByText('Level 5.0')).toBeVisible();
  await expect(page.getByText(CLUB)).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL('/games');

  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await logIn(other, await newPlayer(baseURL!));
  await other.goto(FEED);
  await expect((await findRow(other, id)).getByRole('link')).toContainText(CLUB);
  await context.close();
});

test('a second game at the same time is refused by the time field', async ({ page, baseURL }) => {
  await openForm(page, baseURL!);
  await pickClub(page);
  await postButton(page).click();
  await expect(page).toHaveURL(GAME_PAGE);
  await page.goto('/games/new');
  await pickClub(page);

  await postButton(page).click();

  const from = page.getByLabel('From');
  await expect(from).toHaveAccessibleDescription('You already have a game at that time.');
  await expect(from).toBeFocused();
  await expect(page).toHaveURL('/games/new');
});

test('the form and the club sheet do not overflow sideways at 320px', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openForm(page, baseURL!);
  await postButton(page).click();
  await expect(page.getByText('Choose a club.')).toBeVisible();
  await expectNoOverflow(page);

  await page.getByRole('button', { name: /^Club/ }).click();
  await expect(page.getByRole('radio', { name: new RegExp(CLUB) })).toBeAttached();
  // The search is not focused, which would open the keyboard of a phone.
  await expect(page.getByRole('searchbox')).not.toBeFocused();
  await expectNoOverflow(page);
  const list = page.getByRole('dialog').locator('[tabindex="-1"]');
  expect(await list.evaluate((one) => one.scrollWidth - one.clientWidth)).toBe(0);
});

test('the author marks the court as booked, and others are only told', async ({
  page,
  browser,
  baseURL,
}) => {
  const { id, author } = await postGame(baseURL!);
  await logIn(page, author);
  await page.goto(`/games/${id}`);

  await page.getByRole('button', { name: /^Mark as booked/ }).click();

  await expect(page.getByRole('button', { name: /^Undo/ })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Undo/ })).toBeVisible();

  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await logIn(other, await newPlayer(baseURL!));
  await other.goto(`/games/${id}`);
  await expect(other.getByRole('listitem').getByText('Court booked')).toBeVisible();
  await expect(other.getByRole('button', { name: /booked|undo/i })).toHaveCount(0);
  await context.close();
});

test('the page of the author does not overflow sideways at 320px', async ({ page, baseURL }) => {
  const { id, author } = await postGame(baseURL!);
  await page.setViewportSize({ width: 320, height: 568 });
  await logIn(page, author);
  await page.goto(`/games/${id}`);
  await expect(page.getByRole('button', { name: /^Mark as booked/ })).toBeVisible();
  await expectNoOverflow(page);

  await page.getByRole('button', { name: /^Mark as booked/ }).click();
  await expect(page.getByRole('button', { name: /^Undo/ })).toBeVisible();
  await expectNoOverflow(page);
});

async function drag(page: Page, from: number, to: number) {
  // The input covers the track, from the middle of one end position to the other.
  await lowest(page).scrollIntoViewIfNeeded();
  const track = (await lowest(page).boundingBox())!;
  const x = (level: number) => track.x + ((level - LOWEST) / (HIGHEST - LOWEST)) * track.width;
  const y = track.y + track.height / 2;
  await page.mouse.move(x(from), y);
  await page.mouse.down();
  await page.mouse.move(x(to), y, { steps: DRAG_STEPS });
  await page.mouse.up();
}

async function standBothOn(page: Page, level: number) {
  await lowest(page).press('Home');
  await highest(page).press('End');
  await highest(page).fill(String(level));
  await lowest(page).fill(String(level));
}

async function expectLevels(page: Page, min: string, max: string) {
  await expect(lowest(page)).toHaveValue(min);
  await expect(highest(page)).toHaveValue(max);
}

const SEPARATIONS = [
  { on: 2.5, to: 3.5, min: '2.5', max: '3.5' },
  { on: 3.5, to: 3, min: '3', max: '3.5' },
  { on: 3.5, to: 4.5, min: '3.5', max: '4.5' },
  { on: 5, to: 4, min: '4', max: '5' },
];

test('two handles on the same level can be dragged apart either way', async ({ page, baseURL }) => {
  await openForm(page, baseURL!);

  for (const { on, to, min, max } of SEPARATIONS) {
    await standBothOn(page, on);
    await expectLevels(page, String(on), String(on));

    await drag(page, on, to);

    await expectLevels(page, min, max);
  }

  // A drag does not carry one handle past the other.
  await drag(page, 4, 2.5);
  await drag(page, 2.5, 5);
  await expectLevels(page, '5', '5');
});
