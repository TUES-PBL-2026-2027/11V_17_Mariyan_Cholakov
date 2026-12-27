import type { SetScore } from '@/lib/api';

/** A row of the board: 0 is the upper one, the viewer's own where they played. */
export type Side = 0 | 1;

export const SIDES: readonly Side[] = [0, 1];

export const otherSide = (side: Side): Side => (side === 0 ? 1 : 0);

export interface Cell {
  value: number | null;
  /** The points of a tiebreak its loser made, under their games. */
  tiebreak: number | null;
  isWinner: boolean;
}

export interface Column {
  isMatchTiebreak: boolean;
  cells: readonly [Cell, Cell];
}

/** What a set is decided by: its games, or the points where it has none. */
const numbers = ({ matchTiebreak, ...set }: SetScore) =>
  matchTiebreak ? ([set.tiebreak1, set.tiebreak2] as const) : ([set.games1, set.games2] as const);

/** Null while a number is missing or the two are level. */
export function setWinner(set: SetScore): Side | null {
  const [first, second] = numbers(set);
  if (first === null || second === null || first === second) return null;
  return first > second ? 0 : 1;
}

export function toColumn(set: SetScore): Column {
  const winner = setWinner(set);
  const values = numbers(set);
  const points = [set.tiebreak1, set.tiebreak2] as const;
  const cell = (side: Side): Cell => ({
    value: values[side],
    tiebreak: set.matchTiebreak || winner === side ? null : points[side],
    isWinner: winner === side,
  });
  return { isMatchTiebreak: set.matchTiebreak, cells: [cell(0), cell(1)] };
}

export function setsWon(sets: readonly SetScore[]): [number, number] {
  const won = (side: Side) => sets.filter((set) => setWinner(set) === side).length;
  return [won(0), won(1)];
}
