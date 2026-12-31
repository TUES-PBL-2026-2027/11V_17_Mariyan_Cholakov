/* One world with something on every screen, and the list of the screens and sheets in it. */
import { expect, type Page } from '@playwright/test';
import {
  configureApi,
  confirmMatch,
  disputeMatch,
  enterGameResult,
  getGame,
  joinGame,
  login,
} from '../src/lib/api';
import { DISTRICT, postGame } from './feed';
import { seedRanked } from './ranked';
import { startGameEarlier } from './test-db';
import { matchesOf, play, seedDrawn, seedOpen, TWO_SETS } from './tournament-steps';
import { actAs, createUser, type Credentials } from './users';

const HOUR = 60 * 60 * 1000;

export interface Screen {
  name: string;
  path: string;
  /** Signed out when left out. */
  as?: Credentials;
  /** What has to be in place before the page is loaded. */
  prepare?: (page: Page) => Promise<void>;
  /** What brings the screen to the state that is looked at, such as opening a sheet. */
  open?: (page: Page) => Promise<void>;
}

const press = (name: string | RegExp) => async (page: Page) => {
  await page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .click();
};

const sheet = (name: string | RegExp) => async (page: Page) => {
  await press(name)(page);
  await expect(page.getByRole('dialog')).toBeVisible();
};

/** A started singles game between two of the group. */
async function startedGame(baseUrl: string, host: Credentials, guest: Credentials) {
  const { id } = await postGame(baseUrl, { author: host });
  await actAs(baseUrl, guest);
  await joinGame(id);
  await startGameEarlier(id);
  return id;
}

/** One game in each state a score can be in. */
async function scores(baseUrl: string, me: Credentials, other: Credentials) {
  const toEnter = await startedGame(baseUrl, me, other);
  const sent = async () => {
    const id = await startedGame(baseUrl, other, me);
    await actAs(baseUrl, other);
    return (await enterGameResult(id, { sets: TWO_SETS })).id;
  };
  const toConfirm = await sent();
  const disputed = await sent();
  const notPlayed = await sent();
  const confirmed = await sent();
  await actAs(baseUrl, me);
  const sets = [...TWO_SETS].map((set) => ({ ...set, games1: set.games2, games2: set.games1 }));
  await disputeMatch(disputed, { reason: 'WRONG_SCORE', proposedSets: sets });
  await disputeMatch(notPlayed, { reason: 'DIDNT_PLAY' });
  await confirmMatch(confirmed);
  return { toEnter, toConfirm, disputed, notPlayed, confirmed };
}

async function doublesGame(baseUrl: string, players: Credentials[]) {
  const [host, ...others] = players as [Credentials, ...Credentials[]];
  const { id } = await postGame(baseUrl, { author: host, format: 'DOUBLES' });
  for (const player of others) {
    await actAs(baseUrl, player);
    await joinGame(id);
  }
  await startGameEarlier(id);
  return id;
}

async function games(baseUrl: string, me: Credentials, other: Credentials, groupId: number) {
  const mine = await postGame(baseUrl, { author: me, startsAt: Date.now() + 3 * HOUR });
  await actAs(baseUrl, other);
  await joinGame(mine.id);
  const theirs = await postGame(baseUrl, { startsAt: Date.now() + 5 * HOUR, note: 'New balls.' });
  const inGroup = await postGame(baseUrl, {
    author: other,
    startsAt: Date.now() + 7 * HOUR,
    groupId,
  });
  await actAs(baseUrl, me);
  return {
    mine: mine.id,
    theirs: theirs.id,
    inGroup: inGroup.id,
    code: (await getGame(theirs.id)).shareCode,
  };
}

const PLAYERS = [
  'Konstantin Aleksandrov',
  'Boris Kirov',
  'Vera Ilieva',
  'Georgi Todorov',
  'Deni Marinov',
];

/** One tournament taking entries, and one drawn in each format. */
async function tournaments(baseUrl: string) {
  const open = await seedOpen(baseUrl, PLAYERS.slice(0, 3));
  const knockout = await seedDrawn(baseUrl, 'SINGLE_ELIMINATION', PLAYERS);
  const league = await seedDrawn(baseUrl, 'ROUND_ROBIN', PLAYERS.slice(0, 3));
  const [admin, boris] = league.players as [Credentials, Credentials];
  const matches = await matchesOf(baseUrl, admin, league.id);
  const first = matches.find((match) =>
    PLAYERS.slice(0, 2).every((name) =>
      [match.player1?.displayName, match.player2?.displayName].includes(name),
    ),
  )!;
  await play(baseUrl, league.id, first, [admin, boris]);
  const all = await matchesOf(baseUrl, knockout.players[0]!, knockout.id);
  return { open, knockout, league, nextMatch: all.find((one) => one.canGiveWalkover)!.id };
}

export async function buildWorld(baseUrl: string) {
  const group = await seedRanked(baseUrl);
  const me = group.admin;
  const [other] = group.members as [Credentials];
  const score = await scores(baseUrl, me, other);
  const game = await games(baseUrl, me, other, group.id);
  const cup = await tournaments(baseUrl);
  const fresh = await createUser(baseUrl, { withProfile: false });
  const loner = await createUser(baseUrl, { district: DISTRICT });
  const [, third] = group.members as [Credentials, Credentials];
  const doubles = await doublesGame(baseUrl, [me, other, third, loner]);
  return { group, me, other, score, game, cup, fresh, loner, doubles };
}

export type World = Awaited<ReturnType<typeof buildWorld>>;

export async function tokenOf(baseUrl: string, credentials: Credentials) {
  configureApi({ baseUrl });
  return (await login(credentials)).token;
}

const step = async (page: Page) => page.getByRole('button', { name: 'Continue' }).click();

function publicScreens({ game, group }: World): Screen[] {
  return [
    { name: 'welcome', path: '/' },
    { name: 'log in', path: '/login' },
    { name: 'log in refused', path: '/login', open: press('Log in') },
    { name: 'register', path: '/register' },
    { name: 'register refused', path: '/register', open: press('Create account') },
    { name: 'shared game', path: `/g/${game.code}` },
    { name: 'group invite', path: `/j/${group.inviteCode}` },
    { name: 'not found', path: '/nowhere' },
    { name: 'offline', path: '/offline' },
  ];
}

function onboardingScreens({ fresh }: World): Screen[] {
  const screen = (name: string, open?: Screen['open']) => ({
    name,
    path: '/onboarding',
    as: fresh,
    open,
  });
  const toLevel = async (page: Page) => {
    await page.getByRole('radio').first().check();
    await step(page);
  };
  const toYear = async (page: Page) => {
    await toLevel(page);
    await page.getByRole('radio', { name: /Intermediate/ }).check();
    await step(page);
  };
  return [
    screen('onboarding district'),
    screen('onboarding district missing', step),
    screen('onboarding level', toLevel),
    screen('onboarding year', toYear),
  ];
}

const keys = (digits: string) => async (page: Page) => {
  for (const digit of digits) {
    await page.getByRole('button', { name: digit, exact: true }).click();
  }
};

function gameScreens({ me, other, score, game, loner, doubles }: World): Screen[] {
  const as = me;
  const entry = `/games/${score.toEnter}/score`;
  return [
    { name: 'games', path: '/games', as },
    { name: 'games, level filter', path: '/games', as, open: sheet('Level') },
    { name: 'games, date filter', path: '/games', as, open: sheet('Any time') },
    { name: 'games, distance filter', path: '/games', as, open: sheet('Distance') },
    { name: 'games, nothing matches', path: '/games?levelMin=5&levelMax=5', as: loner },
    { name: 'post a game', path: '/games/new', as },
    { name: 'post a game, clubs', path: '/games/new', as, open: sheet(/^Club/) },
    { name: 'post a game, times', path: '/games/new', as, open: sheet(/^Start/) },
    { name: 'post a game refused', path: '/games/new', as, open: press('Post game') },
    { name: 'own game', path: `/games/${game.mine}`, as },
    { name: 'own game, cancel', path: `/games/${game.mine}`, as, open: sheet('Cancel game') },
    { name: 'open game', path: `/games/${game.theirs}`, as: loner },
    { name: 'game not available', path: '/games/999999999', as },
    { name: 'joined game, leave', path: `/games/${game.mine}`, as: other, open: sheet('Leave') },
    { name: 'enter score', path: entry, as },
    { name: 'enter score, tiebreak', path: entry, as, open: keys('766776') },
    {
      name: 'enter score, match tiebreak',
      path: entry,
      as,
      open: async (page) => {
        await keys('6446')(page);
        await page.locator('label', { hasText: 'Match tiebreak' }).click();
      },
    },
    { name: 'enter score refused', path: entry, as, open: press(/^Send/) },
    { name: 'enter doubles score', path: `/games/${doubles}/score`, as },
  ];
}

function matchScreens({ me, other, score }: World): Screen[] {
  const as = me;
  return [
    { name: 'score to confirm', path: `/matches/${score.toConfirm}`, as },
    { name: 'dispute form', path: `/matches/${score.toConfirm}/dispute`, as },
    { name: 'score sent', path: `/matches/${score.toConfirm}`, as: other },
    { name: 'disputed by me', path: `/matches/${score.disputed}`, as },
    { name: 'disputed, to answer', path: `/matches/${score.disputed}`, as: other },
    {
      name: 'disputed, accept',
      path: `/matches/${score.disputed}`,
      as: other,
      open: sheet(/^Accept /),
    },
    { name: 'disputed, not played', path: `/matches/${score.notPlayed}`, as: other },
    { name: 'confirmed score', path: `/matches/${score.confirmed}`, as },
  ];
}

function groupScreens({ me, group }: World): Screen[] {
  const as = me;
  const path = `/groups/${group.id}`;
  return [
    { name: 'groups', path: '/groups', as },
    { name: 'new group', path: '/groups/new', as },
    { name: 'new group refused', path: '/groups/new', as, open: press('Create group') },
    { name: 'group leaderboard', path, as },
    { name: 'group games', path: `${path}?tab=games`, as },
    { name: 'group players', path: `${path}?tab=players`, as },
    { name: 'group member sheet', path: `${path}?tab=players`, as, open: sheet(/Bobi/) },
    { name: 'group leave sheet', path: `${path}?tab=players`, as, open: sheet('Leave group') },
    { name: 'group delete sheet', path: `${path}?tab=players`, as, open: sheet('Delete group') },
    { name: 'group tournaments', path: `${path}?tab=tournaments`, as },
    { name: 'group invite link', path: `${path}/invite`, as },
    { name: 'past result', path: `${path}/past-result`, as },
    { name: 'past result refused', path: `${path}/past-result`, as, open: press(/^(Add|Send)/) },
  ];
}

function tournamentScreens({ cup }: World): Screen[] {
  const { open, knockout, league, nextMatch } = cup;
  const admin = open.players[0]!;
  const drawn = knockout.players[0]!;
  const path = `/tournaments/${knockout.id}`;
  const match = `${path}/matches/${nextMatch}`;
  return [
    { name: 'new tournament', path: `/groups/${open.groupId}/tournaments/new`, as: admin },
    { name: 'tournament open', path: `/tournaments/${open.id}`, as: admin },
    {
      name: 'tournament draw sheet',
      path: `/tournaments/${open.id}`,
      as: admin,
      open: sheet('Make draw'),
    },
    {
      name: 'tournament delete sheet',
      path: `/tournaments/${open.id}`,
      as: admin,
      open: sheet('Delete tournament'),
    },
    { name: 'knockout draw', path, as: drawn },
    { name: 'knockout schedule', path: `${path}?tab=schedule`, as: drawn },
    { name: 'knockout players', path: `${path}?tab=players`, as: drawn },
    { name: 'round robin', path: `/tournaments/${league.id}`, as: league.players[0]! },
    { name: 'tournament match', path: match, as: drawn },
    { name: 'tournament match, enter score', path: match, as: knockout.players[3]! },
    { name: 'tournament walkover sheet', path: match, as: drawn, open: sheet('Walkover') },
    {
      name: 'tournament move sheet',
      path: match,
      as: drawn,
      open: sheet('Reschedule'),
    },
  ];
}

function playerScreens({ me, group, loner }: World): Screen[] {
  const as = me;
  return [
    { name: 'rankings city', path: '/rankings', as },
    { name: 'rankings age filter', path: '/rankings', as, open: sheet(/age/i) },
    { name: 'rankings area', path: '/rankings?tab=district', as },
    { name: 'rankings group', path: '/rankings?tab=group', as },
    { name: 'me', path: '/me', as },
    { name: 'me, rating help', path: '/me', as, open: sheet('How ratings work') },
    { name: 'me, new player', path: '/me', as: loner },
    { name: 'my games', path: '/me/games', as },
    { name: 'my played games', path: '/me/games?tab=past', as },
    { name: 'player', path: `/players/${group.ids[0]}`, as },
    { name: 'notifications', path: '/notifications', as },
    { name: 'settings', path: '/settings', as },
    { name: 'settings level', path: '/settings', as, open: sheet(/^Level/) },
  ];
}

/** An answer of the wrong shape breaks the screen; none at all leaves it unread. */
function failureScreens({ me }: World): Screen[] {
  const as = me;
  const answer = (body: string) => async (page: Page) => {
    await page.route('**/api/me/groups', (route) =>
      route.fulfill({ contentType: 'application/json', body }),
    );
  };
  return [
    { name: 'broken screen', path: '/groups', as, prepare: answer('[null]') },
    {
      name: 'not loaded',
      path: '/groups',
      as,
      prepare: async (page) => {
        await page.route('**/api/me/groups', (route) => route.abort());
      },
    },
  ];
}

export const screensOf = (world: World): Screen[] => [
  ...failureScreens(world),
  ...publicScreens(world),
  ...onboardingScreens(world),
  ...gameScreens(world),
  ...matchScreens(world),
  ...groupScreens(world),
  ...tournamentScreens(world),
  ...playerScreens(world),
];

/** Waits until nothing on the screen is still being read. */
export async function settled(page: Page) {
  await expect(page.getByRole('heading').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('status').filter({ hasText: /loading|opening/i })).toHaveCount(0);
}
