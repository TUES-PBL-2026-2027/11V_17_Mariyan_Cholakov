import {
  confirmMatch,
  createTournament,
  enterTournament,
  enterTournamentResult,
  getBracket,
  makeDraw,
  type BracketMatch,
  type TournamentFormat,
} from '../src/lib/api';
import { addDays, dayOf } from '../src/lib/sofia-time';
import { seedGroup } from './group';
import { actAs, type Credentials } from './users';

const set = (games1: number, games2: number) => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
});
export const TWO_SETS = [set(6, 4), set(6, 3)];

/* Equal ratings, so the seeds follow the order of entering: the admin's own entry comes first. */
export async function seedPlayers(baseUrl: string, names: string[]) {
  const [admin, ...members] = names;
  const group = await seedGroup(baseUrl, { name: 'E2E club', admin: admin!, members });
  return { groupId: group.id, players: [group.admin, ...group.members] };
}

export async function enterAll(baseUrl: string, id: number, players: Credentials[]) {
  for (const player of players) {
    await actAs(baseUrl, player);
    await enterTournament(id);
  }
}

/** A tournament still taking entries, with everyone in it. */
export async function seedOpen(
  baseUrl: string,
  names: string[],
  format: TournamentFormat = 'SINGLE_ELIMINATION',
  name = 'E2E cup',
) {
  const { groupId, players } = await seedPlayers(baseUrl, names);
  await actAs(baseUrl, players[0]!);
  // A week ahead, so that no match is being played whenever the tests run.
  const startsOn = addDays(dayOf(new Date()), 7);
  const { id } = await createTournament(groupId, { name, format, startsOn });
  await enterAll(baseUrl, id, players);
  return { id, groupId, players };
}

/** A tournament drawn through the API, with everyone in it. */
export async function seedDrawn(
  baseUrl: string,
  format: TournamentFormat,
  names: string[],
  name = 'E2E cup',
) {
  const seeded = await seedOpen(baseUrl, names, format, name);
  await actAs(baseUrl, seeded.players[0]!);
  const bracket = await makeDraw(seeded.id, {
    courts: 2,
    firstMatchAt: '10:00',
    matchMinutes: 60,
  });
  return { ...seeded, bracket };
}

export async function matchesOf(baseUrl: string, viewer: Credentials, id: number) {
  await actAs(baseUrl, viewer);
  const bracket = await getBracket(id);
  return bracket.rounds.flatMap((round) => round.matches);
}

/** The first player enters a win and the second confirms it. */
export async function play(
  baseUrl: string,
  id: number,
  match: BracketMatch,
  [first, second]: [Credentials, Credentials],
) {
  await actAs(baseUrl, first);
  const entered = await enterTournamentResult(id, match.id, TWO_SETS);
  await actAs(baseUrl, second);
  await confirmMatch(entered.id);
}
