import { expect, test, type Page } from '@playwright/test';
import { joinGame } from '../src/lib/api';
import { DISTRICT, expectNoOverflow, logIn, postGame } from './feed';
import { actAs, createUser, type Credentials } from './users';

const bell = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

async function join(baseUrl: string, gameId: number, name: string) {
  await actAs(baseUrl, await createUser(baseUrl, { name }));
  await joinGame(gameId);
}

async function newAuthor(baseUrl: string): Promise<Credentials> {
  return createUser(baseUrl, { district: DISTRICT });
}

test('a notification leads to its game and counts as read', async ({ page, baseURL }) => {
  const author = await newAuthor(baseURL!);
  const { id } = await postGame(baseURL!, { author });
  await join(baseURL!, id, 'Stefan K');
  await logIn(page, author);

  await bell(page, 'Notifications, 1 new').click();
  const row = page.getByRole('region', { name: 'New' }).getByRole('link');
  await expect(row).toContainText('Stefan K joined your game.');
  const marked = page.waitForResponse((response) => response.url().endsWith('/read'));
  await row.click();

  await expect(page).toHaveURL(`/games/${id}`);
  // Going back reads the list again, so the server has to know by then.
  await marked;
  await page.goBack();
  await expect(page.getByRole('region', { name: 'Earlier' }).getByRole('link')).toHaveCount(1);
  await page.goBack();
  await expect(bell(page, 'Notifications')).toBeVisible();
});

test('all notifications can be marked as read at once', async ({ page, baseURL }) => {
  const author = await newAuthor(baseURL!);
  const { id } = await postGame(baseURL!, { author, format: 'DOUBLES' });
  await join(baseURL!, id, 'Stefan K');
  await join(baseURL!, id, 'Ivan D');
  await page.setViewportSize({ width: 320, height: 568 });
  await logIn(page, author);
  await expectNoOverflow(page);
  await bell(page, 'Notifications, 2 new').click();
  await expect(page.getByRole('region', { name: 'New' }).getByRole('link')).toHaveCount(2);
  await expectNoOverflow(page);

  await page.getByRole('button', { name: 'Mark all as read' }).click();

  const earlier = page.getByRole('region', { name: 'Earlier' }).getByRole('link');
  await expect(earlier).toHaveCount(2);
  await page.reload();
  await expect(earlier).toHaveCount(2);
  await expect(page.getByRole('region', { name: 'New' })).toBeHidden();
});
