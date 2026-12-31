import { expect, test, type Page } from '@playwright/test';
import { getMatch, type SetScore } from '../src/lib/api';
import { addDays, dayOf, instantAt } from '../src/lib/sofia-time';
import { answer, signedIn } from './dispute-steps';
import { expectNoOverflow, logIn } from './feed';
import { seedGroup } from './group';
import { actAs, type Credentials } from './users';
import { scoreRows } from './score-rows';

const NARROW = { width: 320, height: 568 };
const DAYS_AGO = 40;
const NOON = 12 * 60;

const set = (games1: number, games2: number): SetScore => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
});
// Bobi is the first side. No set reads the same from both ends, so a swapped one would show.
const ADDED = [set(6, 4), set(3, 6), set(7, 5)];
const CORRECTED = [set(6, 4), set(2, 6), set(5, 7)];

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const rows = (page: Page) => page.getByRole('table').getByRole('row');
/** A score as a page writes it, with the joiners that keep a set on one line. */
const written = (sets: string) => sets.replaceAll('-', '\\u2060?–\\u2060?');
// Both scores as the first side reads them, and as the second does.
const ADDED_TEXT = written('6-4 3-6 7-5');
const CORRECTED_TEXT = written('6-4 2-6 5-7');
const ADDED_FROM_VERA = written('4-6 6-3 5-7');
const CORRECTED_FROM_VERA = written('4-6 6-2 7-5');
const player = (page: Page, number: number) =>
  page.getByRole('combobox', { name: `Player ${number}` });

const pastGroup = (baseUrl: string, names = ['Bobi', 'Vera']) =>
  seedGroup(baseUrl, { name: 'E2E past results', admin: 'Ana Admin', members: names });

/** Taps a cell and then the number that goes in it. */
async function enter(page: Page, cells: readonly (readonly [string, number])[]) {
  for (const [cell, digit] of cells) {
    await button(page, cell).click();
    await button(page, String(digit)).click();
  }
}

test('an admin adds a past result, the loser corrects it and the winner accepts', async ({
  page,
  browser,
  baseURL,
}) => {
  const group = await pastGroup(baseURL!);
  const [bobi, vera] = group.members as [Credentials, Credentials];
  const day = addDays(dayOf(new Date()), -DAYS_AGO);
  await logIn(page, group.admin);
  await page.goto(`/groups/${group.id}?tab=players`);
  await page.getByRole('link', { name: 'Add result' }).click();
  await expect(title(page, 'Add result')).toBeVisible();
  await player(page, 1).selectOption({ label: 'Bobi' });
  await player(page, 2).selectOption({ label: 'Vera' });
  await page.getByLabel('Date').fill(day);
  await enter(page, [
    ['Bobi, set 1, empty', 6],
    ['Vera, set 1, empty', 4],
    ['Bobi, set 2, empty', 3],
    ['Vera, set 2, empty', 6],
    ['Bobi, set 3, empty', 7],
    ['Vera, set 3, empty', 5],
  ]);

  await button(page, 'Add result').click();

  // The admin did not play, so reads who is asked.
  await expect(page.getByText(/^Sent to Vera · auto-confirms/)).toBeVisible();
  await expect(rows(page)).toHaveText(scoreRows(['Player123', 'Bobi637', 'Vera465']));
  await expect(button(page, 'Confirm score')).toHaveCount(0);
  const address = new URL(page.url()).pathname;
  const id = Number(address.split('/').at(-1));
  await actAs(baseURL!, group.admin);
  const added = await getMatch(id);
  expect(added.sets).toEqual(ADDED);
  expect(added.playedAt).toBe(instantAt(day, NOON).toISOString().replace('.000Z', 'Z'));
  // The form is gone from the history, so going back leaves for the group.
  await page.goBack();
  await expect(page).toHaveURL(`/groups/${group.id}?tab=players`);

  // Vera lost, so only Vera is asked.
  const winner = await signedIn(browser, baseURL!, bobi);
  await winner.goto(address);
  await expect(winner.getByText(/^Waiting for Vera · auto-confirms/)).toBeVisible();
  await expect(button(winner, 'Confirm score')).toHaveCount(0);
  const loser = await signedIn(browser, baseURL!, vera);
  await loser.goto(address);
  await expect(rows(loser)).toHaveText(scoreRows(['Player123', 'You465', 'Bobi637']));
  await expect(button(loser, 'Confirm score')).toBeVisible();
  await expect(loser.getByText('Added by admin')).toBeVisible();
  await loser.getByRole('link', { name: 'Dispute score' }).click();
  await enter(loser, [
    ['You, set 2, 6 games', 6],
    ['Bobi, set 2, 3 games', 2],
    ['Bobi, set 3, 7 games', 5],
    ['You, set 3, 5 games', 7],
  ]);
  await button(loser, 'Send dispute').click();
  await expect(title(loser, 'Score disputed')).toBeVisible();
  await actAs(baseURL!, vera);
  expect((await getMatch(id)).dispute?.proposedSets).toEqual(CORRECTED);
  // Each reads both scores from their own side.
  await expect(loser.getByText(/^You say/)).toHaveText(
    new RegExp(`You say ${CORRECTED_FROM_VERA}\\. A group admin sent ${ADDED_FROM_VERA}\\.`),
  );
  await winner.goto(address);
  await expect(title(winner, 'Answer dispute')).toBeVisible();
  const sent = winner.locator('section').filter({ hasText: 'Admin sent' });
  await expect(sent).toContainText(new RegExp(ADDED_TEXT.replaceAll(' ', '.+')));
  const theirs = winner.locator('section').filter({ hasText: 'Vera says' });
  await expect(theirs).toContainText(new RegExp(CORRECTED_TEXT.replaceAll(' ', '.+')));

  // The admin added the score and has no say in the dispute about it.
  await page.goto(address);
  await expect(title(page, 'Score disputed')).toBeVisible();
  await expect(page.getByText('Waiting for Bobi')).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Accept|Reject)/ })).toHaveCount(0);
  await answer(winner, "Accept Vera's score", 'Accept');
  await expect(title(winner, 'Score confirmed')).toBeVisible();
  await expect(rows(winner)).toHaveText(scoreRows(['Player123', 'You625', 'Vera467']));

  await page.reload();
  await expect(rows(page)).toHaveText(scoreRows(['Player123', 'Bobi625', 'Vera467']));
  await loser.reload();
  await expect(rows(loser)).toHaveText(scoreRows(['Player123', 'You467', 'Bobi625']));
  await winner.context().close();
  await loser.context().close();
});

test('the second player disputes from their own side, and the first rejects it', async ({
  page,
  browser,
  baseURL,
}) => {
  const group = await pastGroup(baseURL!);
  const [bobiId, veraId] = group.ids as [number, number];
  await logIn(page, group.admin);
  await page.goto(`/groups/${group.id}/past-result`);
  await player(page, 1).selectOption(String(bobiId));
  await player(page, 2).selectOption(String(veraId));
  await page.getByLabel('Date').fill(addDays(dayOf(new Date()), -DAYS_AGO));
  await enter(page, [
    ['Bobi, set 1, empty', 6],
    ['Vera, set 1, empty', 4],
    ['Bobi, set 2, empty', 6],
    ['Vera, set 2, empty', 2],
  ]);
  await button(page, 'Add result').click();
  await expect(page.getByText(/^Sent to Vera · auto-confirms/)).toBeVisible();
  const address = new URL(page.url()).pathname;

  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await logIn(page, group.members[1]!);
  await page.goto(`${address}/dispute`);
  await expect(rows(page)).toHaveText(scoreRows(['Player12', 'VYou42', 'BBobi66']));
  await enter(page, [['You, set 2, 2 games', 3]]);
  await button(page, 'Send dispute').click();

  await expect(title(page, 'Score disputed')).toBeVisible();
  await actAs(baseURL!, group.members[1]!);
  const { dispute } = await getMatch(Number(address.split('/').at(-1)));
  expect(dispute?.proposedSets).toEqual([set(6, 4), set(6, 3)]);

  const first = await signedIn(browser, baseURL!, group.members[0]!);
  await first.goto(address);
  await answer(first, "Reject Vera's score", 'Reject');
  await expect(title(first, 'Not counted')).toBeVisible();
  await page.reload();
  await expect(title(page, 'Not counted')).toBeVisible();
  await first.context().close();
});

test('an admin who played asks only the other one', async ({ page, baseURL }) => {
  const group = await pastGroup(baseURL!);
  await logIn(page, group.admin);
  await page.goto(`/groups/${group.id}/past-result`);
  await player(page, 1).selectOption({ label: 'Ana Admin' });
  await player(page, 2).selectOption({ label: 'Vera' });

  await expect(page.getByText(/^Vera has \d+h to confirm/)).toBeVisible();
  await page.getByLabel('Date').fill(dayOf(new Date()));
  await enter(page, [
    ['Ana Admin, set 1, empty', 6],
    ['Vera, set 1, empty', 1],
  ]);
  await button(page, 'Add result').click();

  await expect(page.getByText(/^Sent to Vera · auto-confirms/)).toBeVisible();
  await expect(button(page, 'Confirm score')).toHaveCount(0);
  await expect(rows(page)).toHaveText(scoreRows(['Player1', 'You6', 'Vera1']));
});

test('a member who is not an admin gets no form', async ({ page, baseURL }) => {
  const group = await pastGroup(baseURL!);
  await logIn(page, group.members[0]!);
  await page.goto(`/groups/${group.id}?tab=players`);
  await expect(page.getByText('Vera', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Add result' })).toHaveCount(0);

  await page.goto(`/groups/${group.id}/past-result`);

  await expect(page.getByText('Only an admin can add past results')).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to group' }).click();
  await expect(page).toHaveURL(`/groups/${group.id}?tab=players`);
});

test('adding a past result fits a narrow screen with long names', async ({ page, baseURL }) => {
  await page.setViewportSize(NARROW);
  const long = 'Borislavova'.repeat(5);
  const group = await pastGroup(baseURL!, [long, 'Lozenets'.repeat(7)]);
  await logIn(page, group.admin);
  await page.goto(`/groups/${group.id}/past-result`);
  await player(page, 1).selectOption({ label: long });
  await player(page, 2).selectOption(String(group.ids[1]));
  await button(page, 'Add result').click();
  await expect(page.getByText('Choose the day it was played.')).toBeVisible();
  await expect(page.getByLabel('Date')).toBeFocused();
  await expectNoOverflow(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expectNoOverflow(page);
});
