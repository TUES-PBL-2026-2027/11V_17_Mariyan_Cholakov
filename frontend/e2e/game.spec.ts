import { expect, test, type Page } from '@playwright/test';
import { DISTRICT, expectNoOverflow, findRow, logIn, openFeed, postGame } from './feed';
import { createUser } from './users';

const FILTERED = '/games?levelMin=3.5&levelMax=3.5';
const LATE = /costs you 10 reliability points/;

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const dialog = (page: Page) => page.getByRole('dialog');

async function openFromFeed(page: Page, id: number) {
  const row = await findRow(page, id);
  await row.getByRole('link').click();
  await expect(page).toHaveURL(`/games/${id}`);
}

test('a player joins from the game page, leaves, and the feed follows', async ({
  page,
  baseURL,
}) => {
  // Doubles stays in the feed after one player joins.
  const { id } = await postGame(baseURL!, { format: 'DOUBLES' });
  await openFeed(page, baseURL!);
  await page.goto(FILTERED);
  await openFromFeed(page, id);
  await button(page, 'Join doubles').click();
  await expect(page.getByRole('main').getByText('You', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(FILTERED);
  await expect((await findRow(page, id)).getByText("You're in")).toBeVisible();

  await openFromFeed(page, id);
  await button(page, 'Leave').click();
  await expect(dialog(page).getByText(LATE)).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Leave game' }).click();
  await expect(button(page, 'Join doubles')).toBeFocused();
  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page).toHaveURL(FILTERED);
  await expect((await findRow(page, id)).getByRole('button', { name: /^Join/ })).toBeVisible();
});

test('the author cancels, and another player sees the game cancelled', async ({
  page,
  browser,
  baseURL,
}) => {
  const { id, author } = await postGame(baseURL!);
  await logIn(page, author);
  await page.goto(`/games/${id}`);
  await button(page, 'Cancel game').click();
  // Nobody else is in, so it costs nothing.
  await expect(dialog(page).getByRole('button', { name: 'Keep the game' })).toBeVisible();
  await expect(dialog(page).getByText(LATE)).toHaveCount(0);
  await dialog(page).getByRole('button', { name: 'Cancel game' }).click();
  await expect(page.getByText('Nobody can join a cancelled game.')).toBeFocused();

  const context = await browser.newContext({ baseURL });
  await logIn(await context.newPage(), await createUser(baseURL!, { district: DISTRICT }));
  // A new tab, as when a link is opened: the session is there and no page of the app is behind.
  const other = await context.newPage();
  await other.goto(`/games/${id}`);

  await expect(other.getByText('This game was cancelled.')).toBeVisible();
  await expect(other.getByRole('button', { name: /Join/ })).toHaveCount(0);
  // Opened from its address, so there is nothing of the app's to go back to.
  await expect(other.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/games');
  await context.close();
});

test('the game page and its sheet do not overflow sideways at 320px', async ({ page, baseURL }) => {
  const note = `Balls are on me.\nhttps://example.com/${'a'.repeat(100)}`;
  const { id } = await postGame(baseURL!, { format: 'DOUBLES', note });
  await page.setViewportSize({ width: 320, height: 568 });
  await openFeed(page, baseURL!);
  await page.goto(`/games/${id}`);
  await expect(page.getByText('Balls are on me.')).toBeVisible();
  await expectNoOverflow(page);

  await button(page, 'Join doubles').click();
  await expect(page.getByText("You're in").first()).toBeVisible();
  await expectNoOverflow(page);
  await button(page, 'Leave').click();
  await expectNoOverflow(page);
  await page.keyboard.press('Escape');

  await expect(button(page, 'Leave')).toBeFocused();
});
