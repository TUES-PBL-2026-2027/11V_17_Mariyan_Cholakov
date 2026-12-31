import { expect, test } from '@playwright/test';
import { CLUB, expectNoOverflow, findRow, openFeed, postGame, rowOf, soon } from './feed';

test('a game posted by another player is found and joined', async ({ page, baseURL }) => {
  const { id } = await postGame(baseURL!);
  await openFeed(page, baseURL!);
  const row = await findRow(page, id);

  await row.getByRole('button', { name: `Join ${CLUB}` }).click();

  await expect(row.getByText("You're in")).toBeFocused();
  await expect(row.getByRole('button')).toHaveCount(0);
});

test('a second game at the same time is refused with the reason', async ({ page, baseURL }) => {
  const startsAt = soon();
  const { id: first } = await postGame(baseURL!, { startsAt });
  const { id: second } = await postGame(baseURL!, { startsAt });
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
  const { id: beginners } = await postGame(baseURL!, { startsAt, level: 2.5 });
  const { id: solid } = await postGame(baseURL!, { startsAt, level: 4 });
  await openFeed(page, baseURL!);
  await findRow(page, beginners);

  await page.getByRole('button', { name: 'Level' }).click();
  await page.getByRole('dialog').getByLabel('Lowest level').fill('3.5');
  await page.getByRole('dialog').getByLabel('Highest level').fill('4.5');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page).toHaveURL('/games?levelMin=3.5&levelMax=4.5');
  await page.reload();

  await findRow(page, solid);
  await expect(rowOf(page, beginners)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Level: Intermediate to Advanced' })).toBeVisible();
});

test('the games and the filter sheets do not overflow sideways at 320px', async ({
  page,
  baseURL,
}) => {
  const { id } = await postGame(baseURL!);
  await page.setViewportSize({ width: 320, height: 568 });
  await openFeed(page, baseURL!);
  // A joined row has the widest ending.
  const row = await findRow(page, id);
  await row.getByRole('button').click();
  await expect(row.getByText("You're in")).toBeVisible();
  // The chips scroll inside their own strip, so the document is what must not.
  await expectNoOverflow(page);
  for (const chip of ['Level', 'Any time', 'Distance']) {
    await page.getByRole('button', { name: chip }).click();
    await expectNoOverflow(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: chip })).toBeFocused();
  }
});
