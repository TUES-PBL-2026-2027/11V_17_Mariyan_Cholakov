import { addPastResult, confirmMatch } from '../src/lib/api';
import { seedGroup } from './group';
import { actAs } from './users';

const DAY_MS = 24 * 60 * 60 * 1000;
// What it takes to be ranked.
const MATCHES = 3;
const SIX_FOUR = {
  games1: 6,
  games2: 4,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
};

/**
 * A group whose first two members are ranked, so that no leaderboard is empty on a new database.
 * The first has won all the matches between them.
 */
export async function seedRanked(baseUrl: string) {
  const names = { name: 'E2E ranked', admin: 'Ana Admin', members: ['Bobi', 'Vera'] };
  const group = await seedGroup(baseUrl, names);
  const [first, second] = group.ids;
  for (let count = 0; count < MATCHES; count += 1) {
    await actAs(baseUrl, group.admin);
    const playedAt = new Date(Date.now() - DAY_MS).toISOString();
    const sides = { side1: [first!], side2: [second!] };
    const result = { format: 'SINGLES' as const, playedAt, ...sides, sets: [SIX_FOUR] };
    const { id } = await addPastResult(group.id, result);
    await actAs(baseUrl, group.members[1]!);
    await confirmMatch(id);
  }
  return group;
}
