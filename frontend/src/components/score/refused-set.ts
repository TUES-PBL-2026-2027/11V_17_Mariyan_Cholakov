import type { SetScore } from '@/lib/api';

// The one sentence that names a set by its games. A tiebreak's looks alike and means points.
const REFUSED_SET = /^(\d+)-(\d+) is not a possible set score/;

/** Which entered set the server's sentence is about, or null unless it can only be one. */
export function refusedSet(detail: string | undefined, sets: readonly SetScore[]): number | null {
  const named = detail?.match(REFUSED_SET);
  if (!named) return null;
  const [first, second] = [Number(named[1]), Number(named[2])];
  const found = sets.flatMap((set, index) =>
    set.games1 === first && set.games2 === second ? [index] : [],
  );
  return found.length === 1 ? found[0]! : null;
}
