import { expect, test, type Page } from '@playwright/test';
import { dateText, dayOf, shortWeekday, timeText } from '../src/lib/sofia-time';
import { DISTRICT, expectNoOverflow, logIn, postUpcomingGame } from './feed';
import { createUser } from './users';

const NARROW = { width: 320, height: 568 };

interface Shared {
  text: string;
  url: string;
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Stands in for the phone's share sheet and keeps what it was given. */
async function stubShareSheet(page: Page) {
  await page.addInitScript(() => {
    navigator.share = async (data) => {
      sessionStorage.setItem('shared', JSON.stringify(data));
    };
  });
}

async function sharedBy(page: Page): Promise<Shared> {
  const read = () => page.evaluate(() => sessionStorage.getItem('shared'));
  await expect.poll(read).not.toBeNull();
  return JSON.parse((await read())!) as Shared;
}

async function removeShareSheet(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
  });
}

async function openAsPlayer(page: Page, baseUrl: string, id: number) {
  await logIn(page, await createUser(baseUrl, { district: DISTRICT }));
  await page.goto(`/games/${id}`);
}

test('the author shares a link that shows a stranger the same game', async ({
  page,
  browser,
  baseURL,
}) => {
  const { id, shareCode, author, startsAt } = await postUpcomingGame(baseURL!);
  await stubShareSheet(page);
  await logIn(page, author);
  await page.goto(`/games/${id}`);

  await button(page, 'Share').click();
  const { text, url } = await sharedBy(page);
  // The link is on its way, so the author is back among the games.
  await expect(page).toHaveURL(/\/games$/);

  const day = `${shortWeekday(dayOf(startsAt))} ${dateText(dayOf(startsAt))}`;
  expect(text).toBe(`Singles on ${day} at ${timeText(startsAt)}. Intermediate. Anyone?`);
  expect(url).toBe(`${baseURL}/g/${shareCode}`);
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(url);
  const title = `${day} · ${timeText(startsAt)}`;
  await expect(stranger.getByRole('heading', { level: 1 })).toHaveText(title);
  await expect(stranger.getByRole('link', { name: 'Join game' })).toBeVisible();
  await stranger.context().close();
});

test('without a share sheet the link is copied', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { id, shareCode } = await postUpcomingGame(baseURL!);
  await removeShareSheet(page);
  await openAsPlayer(page, baseURL!, id);

  await button(page, 'Share link').click();

  await expect(page.getByText('Link copied')).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(`${baseURL}/g/${shareCode}`);
});

test("the author's bar fits a narrow screen, with the link to copy by hand", async ({
  page,
  baseURL,
}) => {
  const { id, shareCode, author } = await postUpcomingGame(baseURL!);
  await removeShareSheet(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.setViewportSize(NARROW);
  await logIn(page, author);
  await page.goto(`/games/${id}`);
  await expect(button(page, 'Share')).toBeVisible();
  await expectNoOverflow(page);

  await button(page, 'Share').click();

  await expect(page.getByText(`${baseURL}/g/${shareCode}`)).toBeVisible();
  await expectNoOverflow(page);
});

test('the joined bar fits a narrow screen', async ({ page, baseURL }) => {
  const { id } = await postUpcomingGame(baseURL!, 'DOUBLES');
  await page.setViewportSize(NARROW);
  await openAsPlayer(page, baseURL!, id);
  await button(page, 'Join doubles').click();
  await expect(button(page, 'Leave')).toBeVisible();

  await expect(button(page, 'Share link')).toBeVisible();
  await expectNoOverflow(page);
});
