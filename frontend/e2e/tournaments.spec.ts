import { expect, test, type Page } from '@playwright/test';
import {
  enterTournamentResult,
  getMatchTournament,
  getTournament,
  listClubs,
} from '../src/lib/api';
import { addDays, dayOf } from '../src/lib/sofia-time';
import { signedIn } from './dispute-steps';
import { expectNoOverflow, logIn } from './feed';
import {
  enterAll,
  matchesOf,
  play,
  seedDrawn,
  seedOpen,
  seedPlayers,
  TWO_SETS,
} from './tournament-steps';
import { actAs, type Credentials } from './users';

// Several players and many screens in one go.
const LONG = 90_000;
const NARROW = { width: 320, height: 568 };
const PLAYERS = ['Ana Petrova', 'Boris Kirov', 'Vera Ilieva', 'Georgi Todorov'];

const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });

/** Fills two sets, the viewer's side first, and sends them. */
async function enterWin(page: Page, opponent: string) {
  for (const digit of ['6', '4', '6', '3']) {
    await page.getByRole('button', { name: digit, exact: true }).click();
  }
  await page.getByRole('button', { name: `Send to ${opponent}` }).click();
  await expect(page.getByText('This score is waiting to be confirmed.')).toBeVisible();
}

const cardOf = (page: Page, title: string) =>
  page.getByRole('link', { name: new RegExp(`^${title}\\.`) });

/** Opens the sheet behind a button, looks at its width and closes it again. */
async function expectSheetFits(page: Page, opener: string, close: string) {
  await page.getByRole('button', { name: opener }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectNoOverflow(page);
  await page.getByRole('dialog').getByRole('button', { name: close }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

async function switchTo(page: Page, user: Credentials) {
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await logIn(page, user);
}

// What the screens rely on and would miss without any error.
test('the server answers with what the screens read', async ({ baseURL }) => {
  const open = await seedOpen(baseURL!, ['Ana Petrova']);
  await actAs(baseURL!, open.players[0]!);

  expect(await getTournament(open.id)).toMatchObject({ full: false, canDelete: true });
  await expect(getMatchTournament(999_999_999)).rejects.toMatchObject({ status: 404 });
  for (const club of await listClubs()) expect(club).toHaveProperty('websiteUrl');
});

test('a knockout from creating it to its winner', async ({ page, browser, baseURL }) => {
  test.setTimeout(LONG);
  const { groupId, players } = await seedPlayers(baseURL!, PLAYERS);
  const [admin, boris, vera, georgi] = players as [
    Credentials,
    Credentials,
    Credentials,
    Credentials,
  ];
  await logIn(page, admin);
  await page.goto(`/groups/${groupId}?tab=tournaments`);
  await expect(page.getByRole('heading', { name: 'No tournaments yet' })).toBeVisible();
  await page.getByRole('link', { name: 'New tournament' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Winter Cup');
  // Today's first match may already be in the past, and such a draw is refused.
  await page.getByLabel('Start date').fill(addDays(dayOf(new Date()), 7));
  await page.getByRole('button', { name: 'Create tournament' }).click();
  await expect(heading(page, 'Winter Cup')).toBeVisible();
  const id = Number(new URL(page.url()).pathname.split('/').at(-1));

  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Withdraw' })).toBeVisible();
  await enterAll(baseURL!, id, [boris, vera, georgi]);
  await page.reload();
  await expect(page.getByRole('listitem')).toHaveCount(4);
  await page.getByRole('button', { name: 'Make the draw' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Make the draw' }).click();

  await expect(page.getByRole('heading', { name: 'Semifinals' })).toBeVisible();
  // The button that asked went with the open screen.
  await expect(heading(page, 'Winter Cup')).toBeFocused();
  await expect(cardOf(page, 'Final')).toHaveAccessibleName(/Winner of Ana Petrova \/ Georgi/);

  // The first semifinal: entered here, confirmed by the opponent in their own window.
  await page.getByRole('link', { name: /Your next match/ }).click();
  await expect(heading(page, 'Semifinal 1')).toBeVisible();
  await enterWin(page, 'Georgi Todorov');
  const other = await signedIn(browser, baseURL!, georgi);
  await other.goto(
    (await page.getByRole('link', { name: 'Open the score' }).getAttribute('href'))!,
  );
  await other.getByRole('button', { name: 'Confirm score' }).click();
  await expect(other.getByRole('heading', { name: 'Score confirmed' })).toBeVisible();
  await expect(other.getByRole('link', { name: 'Go to Winter Cup' })).toHaveAttribute(
    'href',
    `/tournaments/${id}`,
  );
  await other.context().close();

  await page.goto(`/tournaments/${id}`);
  await expect(cardOf(page, 'Semifinal 1')).toHaveAccessibleName(/Ana Petrova wins/);
  await expect(cardOf(page, 'Final')).toHaveAccessibleName(/Ana Petrova, Seed 1, You vs/);

  // The second one: the admin confirms what a player entered.
  const [second] = (await matchesOf(baseURL!, admin, id)).filter((one) => one.canGiveWalkover);
  await actAs(baseURL!, boris);
  await enterTournamentResult(id, second!.id, TWO_SETS);
  await page.reload();
  await cardOf(page, 'Semifinal 2').click();
  await page.getByRole('button', { name: 'Confirm score' }).click();
  await expect(page.getByText('This score is waiting to be confirmed.')).toBeHidden();
  await expect(page.getByText('Boris Kirov wins')).toBeVisible();

  const final = (await matchesOf(baseURL!, admin, id)).find((one) => one.round === 2)!;
  await play(baseURL!, id, final, [admin, boris]);
  await page.goto(`/tournaments/${id}`);
  await expect(page.getByText('Winner', { exact: true })).toBeVisible();
  await expect(cardOf(page, 'Final')).toHaveAccessibleName(/Ana Petrova wins/);
  await actAs(baseURL!, admin);
  expect((await getTournament(id)).status).toBe('FINISHED');
  await page.goto(`/groups/${groupId}?tab=tournaments`);
  await expect(page.getByRole('listitem')).toContainText('Winner: Ana Petrova');
});

test('a round robin: the table follows, with a move and a walkover', async ({ page, baseURL }) => {
  test.setTimeout(LONG);
  const names = PLAYERS.slice(0, 3);
  const { id, players } = await seedDrawn(baseURL!, 'ROUND_ROBIN', names);
  const [admin, boris, vera] = players as [Credentials, Credentials, Credentials];
  const matches = await matchesOf(baseURL!, admin, id);
  const between = (one: string, two: string) =>
    matches.find((match) => {
      const found = [match.player1?.displayName, match.player2?.displayName];
      return found.includes(one) && found.includes(two);
    })!;
  await logIn(page, admin);
  await page.goto(`/tournaments/${id}`);
  const table = page.getByRole('table', { name: 'Table' });
  await expect(table.getByRole('row')).toHaveCount(4);

  await play(baseURL!, id, between('Ana Petrova', 'Boris Kirov'), [admin, boris]);
  await page.reload();
  await expect(table.getByRole('row').nth(1)).toContainText('Ana Petrova');
  await expect(table.getByRole('row').nth(1)).toContainText('2–0');

  // Between the other two: moved to another court, then given as a walkover.
  await page.goto(`/tournaments/${id}/matches/${between('Boris Kirov', 'Vera Ilieva').id}`);
  await page.getByRole('button', { name: 'Change court or time' }).click();
  await page.getByRole('dialog').getByLabel('Court').fill('Centre court');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText(/Centre court/)).toBeVisible();
  await page.getByRole('button', { name: 'Give a walkover' }).click();
  await page.getByRole('dialog').getByRole('radio', { name: 'Vera Ilieva' }).check();
  await page.getByRole('dialog').getByRole('button', { name: 'Give walkover' }).click();
  await expect(page.getByText('Vera Ilieva goes through without a score.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

  await play(baseURL!, id, between('Ana Petrova', 'Vera Ilieva'), [admin, vera]);
  await page.goto(`/tournaments/${id}?tab=schedule`);
  await expect(page.getByText('Winner', { exact: true })).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(3);
});

test('a narrow screen holds every part', async ({ page, baseURL }) => {
  test.setTimeout(LONG);
  const names = [
    'Konstantin Aleksandrov',
    'Boris Kirov',
    'Vera Ilieva',
    'Georgi Todorov',
    'Deni Marinov',
  ];
  const knockout = await seedDrawn(baseURL!, 'SINGLE_ELIMINATION', names);
  const league = await seedDrawn(baseURL!, 'ROUND_ROBIN', names);
  await page.setViewportSize(NARROW);
  await logIn(page, knockout.players[3]!);

  await page.goto(`/tournaments/${knockout.id}`);
  await expect(page.getByRole('heading', { name: 'Semifinals' })).toBeVisible();
  await expectNoOverflow(page);
  // The draw scrolls inside itself, so the final is reached without moving the page.
  const final = cardOf(page, 'Final');
  await final.focus();
  await expect(final).toBeInViewport();
  for (const tab of ['schedule', 'players']) {
    await page.goto(`/tournaments/${knockout.id}?tab=${tab}`);
    await expect(page.getByRole('listitem').first()).toBeVisible();
    await expectNoOverflow(page);
  }
  await page.goto(`/tournaments/${knockout.id}`);
  await page.getByRole('link', { name: /Your next match/ }).click();
  await expect(page.getByRole('table', { name: 'Score' })).toBeVisible();
  await expectNoOverflow(page);
  await page.goto(`/groups/${knockout.groupId}?tab=tournaments`);
  await expect(page.getByRole('listitem')).toContainText('E2E cup');
  await expectNoOverflow(page);

  await switchTo(page, league.players[0]!);
  await page.goto(`/tournaments/${league.id}`);
  await expect(page.getByRole('table', { name: 'Table' })).toBeVisible();
  await expectNoOverflow(page);
  await expectSheetFits(page, 'Delete tournament', 'Keep it');

  // An admin with a match of their own: the admin's buttons come above the pinned one.
  await page.getByRole('link', { name: /Your next match/ }).click();
  const move = page.getByRole('button', { name: 'Change court or time' });
  const send = page.getByRole('button', { name: /^Send to / });
  await expect(move).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const [above, below] = [(await move.boundingBox())!, (await send.boundingBox())!];
  expect(above.y + above.height).toBeLessThanOrEqual(below.y);
  await expectNoOverflow(page);
  await expectSheetFits(page, 'Change court or time', 'Cancel');
  await expectSheetFits(page, 'Give a walkover', 'Cancel');
});

test('a narrow screen holds an open tournament and its forms', async ({ page, baseURL }) => {
  test.setTimeout(LONG);
  const open = await seedOpen(baseURL!, ['Konstantin Aleksandrov', 'Boris Kirov']);
  await page.setViewportSize(NARROW);
  await logIn(page, open.players[0]!);

  await page.goto(`/tournaments/${open.id}`);
  await expect(page.getByRole('button', { name: 'Make the draw' })).toBeVisible();
  await expectNoOverflow(page);
  await expectSheetFits(page, 'Make the draw', 'Cancel');
  await expectSheetFits(page, 'Delete tournament', 'Keep it');
  await page.goto(`/groups/${open.groupId}/tournaments/new`);
  await expect(page.getByRole('button', { name: 'Create tournament' })).toBeVisible();
  await expectNoOverflow(page);
});
