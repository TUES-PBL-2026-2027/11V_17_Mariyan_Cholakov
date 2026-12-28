import type { SetScore } from '@/lib/api';
import {
  GAMES_IN_TIEBREAK_SET,
  MATCH_TIEBREAK_POINTS,
  MAX_SETS,
  MIN_POINT_LEAD,
  TIEBREAK_POINTS,
} from '@/lib/limits';
import { otherSide, setWinner, SIDES, type Side } from './board';

export interface DraftSet {
  games: readonly [number | null, number | null];
  /** The points of the tiebreak's loser, as typed. */
  points: string;
}

/** The score while it is being entered. The entering player's side is the first. */
export interface Draft {
  sets: readonly DraftSet[];
  isMatchTiebreak: boolean;
  matchWinner: Side | null;
  matchPoints: string;
  selected: { set: number; side: Side };
  partnerId: number | null;
}

const DECIDER = MAX_SETS - 1;
const EMPTY_SET: DraftSet = { games: [null, null], points: '' };

export const EMPTY_DRAFT: Draft = {
  sets: Array.from({ length: MAX_SETS }, () => EMPTY_SET),
  isMatchTiebreak: false,
  matchWinner: null,
  matchPoints: '',
  selected: { set: 0, side: 0 },
  partnerId: null,
};

/** A score that is already there, to be corrected. The first set is chosen. */
export function draftFrom(sets: readonly SetScore[]): Draft {
  const draftSet = ({ games1, games2, tiebreak1, tiebreak2 }: SetScore): DraftSet => ({
    games: [games1, games2],
    points: tiebreak1 === null || tiebreak2 === null ? '' : String(Math.min(tiebreak1, tiebreak2)),
  });
  const decider = sets[DECIDER]?.matchTiebreak ? sets[DECIDER] : null;
  const plain = sets.filter((set) => !set.matchTiebreak).map(draftSet);
  return {
    ...EMPTY_DRAFT,
    sets: EMPTY_DRAFT.sets.map((empty, index) => plain[index] ?? empty),
    isMatchTiebreak: decider !== null,
    matchWinner: decider && setWinner(decider),
    matchPoints: decider ? draftSet(decider).points : '',
  };
}

const SET_FIELDS = ['games1', 'games2', 'tiebreak1', 'tiebreak2', 'matchTiebreak'] as const;

export function isSameScore(one: readonly SetScore[], two: readonly SetScore[]): boolean {
  const same = (set: SetScore, index: number) =>
    SET_FIELDS.every((field) => set[field] === two[index]![field]);
  return one.length === two.length && one.every(same);
}

export const winnerPoints = (loser: number, target: number) =>
  Math.max(target, loser + MIN_POINT_LEAD);

const toPoints = (text: string) => (text === '' ? null : Number(text));

export function isTiebreakSet({ games: [first, second] }: DraftSet): boolean {
  const [high, low] = GAMES_IN_TIEBREAK_SET;
  return (first === high && second === low) || (first === low && second === high);
}

/** Both players' points from the loser's, the winner's row first where it says so. */
function bothPoints(text: string, winner: Side | null, target: number) {
  const loser = toPoints(text);
  if (loser === null || winner === null) return [null, null] as const;
  const points = [loser, loser] as [number, number];
  points[winner] = winnerPoints(loser, target);
  return points;
}

function playedSet(set: DraftSet): SetScore {
  const [games1, games2] = set.games;
  const plain = { games1, games2, tiebreak1: null, tiebreak2: null, matchTiebreak: false };
  if (!isTiebreakSet(set)) return plain;
  const [tiebreak1, tiebreak2] = bothPoints(set.points, setWinner(plain), TIEBREAK_POINTS);
  return { ...plain, tiebreak1, tiebreak2 };
}

function matchTiebreak({ matchPoints, matchWinner }: Draft): SetScore {
  const [tiebreak1, tiebreak2] = bothPoints(matchPoints, matchWinner, MATCH_TIEBREAK_POINTS);
  return { games1: null, games2: null, tiebreak1, tiebreak2, matchTiebreak: true };
}

const isDeciderTiebreak = (draft: Draft, set: number) => set === DECIDER && draft.isMatchTiebreak;

export function setScore(draft: Draft, set: number): SetScore {
  return isDeciderTiebreak(draft, set) ? matchTiebreak(draft) : playedSet(draft.sets[set]!);
}

/** A third set is played only when the first two went one each. */
export function hasThirdSet(draft: Draft): boolean {
  const [first, second] = [0, 1].map((set) => setWinner(playedSet(draft.sets[set]!)));
  return first !== null && second !== null && first !== second;
}

export const offeredSets = (draft: Draft) => (hasThirdSet(draft) ? MAX_SETS : DECIDER);

function isStarted(draft: Draft, set: number) {
  if (isDeciderTiebreak(draft, set)) {
    return draft.matchWinner !== null || draft.matchPoints !== '';
  }
  return draft.sets[set]!.games.some((games) => games !== null);
}

/** What is sent: the sets with something in them, without a third that no longer applies. */
export function enteredSets(draft: Draft): SetScore[] {
  return Array.from({ length: offeredSets(draft) }, (_, set) => set)
    .filter((set) => isStarted(draft, set))
    .map((set) => setScore(draft, set));
}

/** The cells the keypad fills, in the order it goes through them. */
function cells(draft: Draft) {
  return Array.from({ length: offeredSets(draft) }, (_, set) => set).flatMap((set) =>
    SIDES.map((side) => ({ set, side })),
  );
}

/*
 * A match tiebreak is never moved to by itself: the choice of its winner would appear under a
 * finger that is about to press a key again.
 */
function isEmpty(draft: Draft, { set, side }: Draft['selected']) {
  return !isDeciderTiebreak(draft, set) && draft.sets[set]!.games[side] === null;
}

/** The next empty cell after the chosen one, else an earlier one, else the same. */
function nextEmpty(draft: Draft): Draft['selected'] {
  const all = cells(draft);
  const { set, side } = draft.selected;
  const after = all.findIndex((cell) => cell.set === set && cell.side === side) + 1;
  const round = [...all.slice(after), ...all.slice(0, after)];
  return round.find((cell) => isEmpty(draft, cell)) ?? draft.selected;
}

export function changeSet(draft: Draft, set: number, change: Partial<DraftSet>): Draft {
  const sets = draft.sets.map((old, index) => (index === set ? { ...old, ...change } : old));
  return { ...draft, sets };
}

export function typeGames(draft: Draft, value: number): Draft {
  const { set, side } = draft.selected;
  const games = [...draft.sets[set]!.games] as [number | null, number | null];
  games[side] = value;
  const filled = changeSet(draft, set, { games });
  return { ...filled, selected: nextEmpty(filled) };
}

/** Whether the keypad has anything to fill: not while the match tiebreak is chosen. */
export const isKeypadCell = (draft: Draft) => !isDeciderTiebreak(draft, draft.selected.set);

/** A third set that is no longer offered cannot stay chosen. */
export function keepSelectionOffered(draft: Draft): Draft {
  if (draft.selected.set < offeredSets(draft)) return draft;
  return { ...draft, selected: { set: DECIDER - 1, side: otherSide(0) } };
}

export function toggleMatchTiebreak(draft: Draft): Draft {
  const isMatchTiebreak = !draft.isMatchTiebreak;
  return { ...draft, isMatchTiebreak, selected: { set: DECIDER, side: 0 } };
}
