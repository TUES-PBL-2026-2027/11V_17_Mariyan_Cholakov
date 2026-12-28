import type { SetScore } from '@/lib/api';
import { toColumn } from './board';

// A line may break after a dash, and a score must not be cut in two.
const DASH = '\u2060–\u2060';

function setText(set: SetScore): string {
  const { cells } = toColumn(set);
  const tiebreak = cells[0].tiebreak ?? cells[1].tiebreak;
  const games = `${cells[0].value}${DASH}${cells[1].value}`;
  return tiebreak === null ? games : `${games}(${tiebreak})`;
}

/** A score as it is written in a sentence, the upper row's numbers first. */
export function scoreText(sets: readonly SetScore[]): string {
  return sets.map(setText).join(' ');
}
