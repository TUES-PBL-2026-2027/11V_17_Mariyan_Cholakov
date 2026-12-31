import { describe, expect, it } from 'vitest';
import { missing } from './check';
import {
  draftFrom,
  EMPTY_DRAFT,
  enteredSets,
  isSameScore,
  hasThirdSet,
  keepSelectionOffered,
  toggleMatchTiebreak,
  typeGames,
  winnerPoints,
  changeSet,
  type Draft,
} from './draft';
import { refusedSet } from './refused-set';

const typed = (games: number[], from: Draft = EMPTY_DRAFT) => games.reduce(typeGames, from);
const set = (games1: number | null, games2: number | null, more = {}) => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
  ...more,
});

describe('typing games', () => {
  it('goes through the player, the opponent and then the next set', () => {
    expect(typed([6]).selected).toEqual({ set: 0, side: 1 });
    expect(typed([6, 4]).selected).toEqual({ set: 1, side: 0 });
    expect(enteredSets(typed([6, 4, 6, 3]))).toEqual([set(6, 4), set(6, 3)]);
  });

  it('counts zero as a number', () => {
    const draft = typed([6, 0, 0, 6]);

    expect(enteredSets(draft)).toEqual([set(6, 0), set(0, 6)]);
    expect(missing(draft, false)).toBeNull();
  });

  it('offers the third set only when the first two are split', () => {
    expect(hasThirdSet(typed([6, 4, 6, 3]))).toBe(false);
    expect(typed([6, 4, 6, 3]).selected).toEqual({ set: 1, side: 1 });

    const split = typed([6, 4, 3, 6]);
    expect(hasThirdSet(split)).toBe(true);
    expect(split.selected).toEqual({ set: 2, side: 0 });
  });

  it('goes back to an empty cell once there is none ahead', () => {
    const late = { ...EMPTY_DRAFT, selected: { set: 1, side: 1 as const } };

    expect(typed([4], late).selected).toEqual({ set: 0, side: 0 });
  });

  it('does not move by itself to a match tiebreak', () => {
    const chosen = toggleMatchTiebreak(typed([6, 4, 3, 6]));
    const back = { ...chosen, selected: { set: 0, side: 1 as const } };

    expect(typed([0], back).selected).toEqual({ set: 0, side: 1 });
  });

  it('leaves out a third set that no longer applies', () => {
    const three = typed([6, 4, 3, 6, 7, 5]);
    const changed = typed([6], { ...three, selected: { set: 1, side: 0 } });

    expect(enteredSets(three)).toHaveLength(3);
    expect(enteredSets(changed)).toHaveLength(2);
    expect(keepSelectionOffered({ ...changed, selected: { set: 2, side: 0 } }).selected.set).toBe(
      1,
    );
  });
});

describe('a tiebreak', () => {
  it.each([
    [0, 7],
    [5, 7],
    [6, 8],
    [11, 13],
  ])("gives the winner of %i points to the loser's %i", (loser, winner) => {
    expect(winnerPoints(loser, 7)).toBe(winner);
  });

  it('puts the points on the side that has the seven games', () => {
    const lost = changeSet(typed([6, 7]), 0, { points: '5' });
    const won = changeSet(typed([7, 6]), 0, { points: '0' });

    expect(enteredSets(lost)).toEqual([set(6, 7, { tiebreak1: 5, tiebreak2: 7 })]);
    expect(enteredSets(won)).toEqual([set(7, 6, { tiebreak1: 7, tiebreak2: 0 })]);
  });

  it('is asked for before a 7-6 set is sent', () => {
    expect(missing(typed([7, 6]), false)).toMatchObject({ place: 'points-0' });
  });

  it('sends a match tiebreak as points alone, whatever games the set had', () => {
    const three = typed([6, 4, 3, 6, 7, 5]);
    const tiebreak = { ...toggleMatchTiebreak(three), matchPoints: ['9', '11'] as const };

    expect(enteredSets(tiebreak)[2]).toEqual(
      set(null, null, { tiebreak1: 9, tiebreak2: 11, matchTiebreak: true }),
    );
  });

  it('wants the points of both players in a match tiebreak', () => {
    const chosen = toggleMatchTiebreak(typed([6, 4, 3, 6]));

    expect(missing({ ...chosen, matchPoints: ['10', ''] }, false)).toMatchObject({
      place: 'match-points-1',
    });
    expect(missing({ ...chosen, matchPoints: ['', '8'] }, false)).toMatchObject({
      place: 'match-points-0',
    });
  });
});

describe('what is missing', () => {
  it('is the partner, the first set or half of a set', () => {
    expect(missing(EMPTY_DRAFT, true)).toMatchObject({ place: 'partner' });
    expect(missing(EMPTY_DRAFT, false)).toMatchObject({ place: 'cell-0-0' });
    expect(missing(typed([6]), false)).toMatchObject({ place: 'cell-0-1' });
    expect(missing(typed([6, 4, 6]), false)).toMatchObject({ place: 'cell-1-1' });
  });

  it('is nothing in a match of one set, or in an impossible score', () => {
    expect(missing(typed([6, 4]), false)).toBeNull();
    expect(missing(typed([6, 6]), false)).toBeNull();
    expect(enteredSets(typed([6, 6]))).toEqual([set(6, 6)]);
  });
});

describe('the set the server refused', () => {
  const sets = [set(6, 4), set(6, 5)];

  it('is the one set with the games it names', () => {
    expect(refusedSet('6-5 is not a possible set score', sets)).toBe(1);
  });

  it.each([
    ['another sentence', 'The match is not decided: one side needs two sets'],
    ['a tiebreak', '6-4 is not a possible tiebreak to 7'],
    ['games nobody entered', '5-6 is not a possible set score'],
    ['no sentence', undefined],
  ])('is unknown for %s', (_, detail) => {
    expect(refusedSet(detail, sets)).toBeNull();
  });

  it('is unknown when two sets have them', () => {
    expect(refusedSet('6-5 is not a possible set score', [set(6, 5), set(6, 5)])).toBeNull();
  });
});

const points = (games1: number | null, games2: number | null, one: number, two: number) =>
  set(games1, games2, { tiebreak1: one, tiebreak2: two });
const decider = (one: number, two: number) => ({
  ...points(null, null, one, two),
  matchTiebreak: true,
});

describe('a draft of a score already there', () => {
  it.each([
    ['two plain sets', [set(6, 4), set(6, 3)]],
    ['one set only', [set(4, 6)]],
    ['a tiebreak won 7-5', [points(7, 6, 7, 5), set(3, 6), set(6, 2)]],
    ['a tiebreak lost 10-12', [set(6, 4), points(6, 7, 10, 12), set(7, 5)]],
    ['a match tiebreak the first side won', [set(6, 4), set(3, 6), decider(10, 8)]],
    ['a match tiebreak the second side won', [set(4, 6), set(6, 3), decider(11, 13)]],
  ])('sends back %s unchanged', (_, sets) => {
    expect(enteredSets(draftFrom(sets))).toEqual(sets);
    expect(isSameScore(enteredSets(draftFrom(sets)), sets)).toBe(true);
  });

  it('keeps the choice where it is when a full board is typed over', () => {
    const draft = draftFrom([set(6, 4), points(6, 7, 5, 7), set(7, 5)]);

    const fixed = typeGames({ ...draft, selected: { set: 1, side: 1 } }, 3);

    expect(fixed.selected).toEqual({ set: 1, side: 1 });
    // The third set goes, and so do the points of the tiebreak that is no more.
    expect(enteredSets(fixed)).toEqual([set(6, 4), set(6, 3)]);
  });
});
