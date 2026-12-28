import { listMyMatches, type MatchDetails, type MatchStatus } from '@/lib/api';

export const RECENT_COUNT = 5;

/** The statuses of a score that counts. The list is filtered by one at a time. */
const COUNTING: MatchStatus[] = ['CONFIRMED', 'RESOLVED'];

// Compared as moments: as text, a time with a fraction of a second sorts before one without.
const newestFirst = (one: MatchDetails, two: MatchDetails) =>
  Date.parse(two.playedAt) - Date.parse(one.playedAt) || two.id - one.id;

export async function readRecent(): Promise<MatchDetails[]> {
  const pages = await Promise.all(
    COUNTING.map((status) => listMyMatches({ status, size: RECENT_COUNT })),
  );
  return pages
    .flatMap((page) => page.items)
    .sort(newestFirst)
    .slice(0, RECENT_COUNT);
}
