import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { MatchDetails, SetScore } from '@/lib/api';
import { setsWon, toColumn } from './board';
import { team, winText } from './names';
import { orient } from './orient';
import { Scoreboard } from './Scoreboard';

const set = (games1: number | null, games2: number | null, more: Partial<SetScore> = {}) => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
  ...more,
});
const SETS = [
  set(6, 4),
  set(6, 7, { tiebreak1: 5, tiebreak2: 7 }),
  set(null, null, { tiebreak1: 10, tiebreak2: 8, matchTiebreak: true }),
];
const player = (userId: number, displayName: string) => ({ userId, displayName });
const MATCH = {
  side1: [player(1, 'Ana'), player(2, 'Bobi')],
  side2: [player(3, 'Vera'), player(4, 'Gosho')],
  sets: SETS,
  winnerSide: 1,
} as MatchDetails;

/** The words of each row of the table. */
function rows(viewerId: number) {
  const { sides, sets, isPlayer } = orient(MATCH, viewerId);
  const [first, second] = sides.map((side) => side.map((one) => one.displayName));
  const names = [team(first!, isPlayer).name, team(second!).name] as const;
  const view = render(<Scoreboard names={names} columns={sets.map(toColumn)} />);
  const table = within(view.container).getByRole('table', { name: 'Score' });
  const read = within(table)
    .getAllByRole('row')
    .map((row) => row.textContent);
  view.unmount();
  return read;
}

describe('Scoreboard', () => {
  it('shows the first side on top to one of its players, as You', () => {
    expect(rows(1)).toEqual(['Player12TB', 'You & Bobi66tiebreak (5)10', 'Vera & Gosho478']);
  });

  it('turns the sets round for a player of the second side', () => {
    expect(rows(4).slice(1)).toEqual(['You & Vera478', 'Ana & Bobi66tiebreak (5)10']);
  });

  it('keeps the order for someone who did not play', () => {
    expect(rows(99)[1]).toBe('Ana & Bobi66tiebreak (5)10');
  });

  it('names its cells as cells of a table', () => {
    render(<Scoreboard names={['You', 'Vera']} columns={[toColumn(SETS[0]!)]} />);

    expect(screen.getByRole('rowheader', { name: 'You' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Set 1' })).toBeInTheDocument();
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['6', '4']);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('who won', () => {
  const sets = setsWon(SETS);

  it.each([
    [team(['Ana'], true), team(['Vera']), 0, 'You win 2–1'],
    [team(['Ana'], true), team(['Vera']), 1, 'Vera wins 1–2'],
    [team(['Ana', 'Bobi'], true), team(['Vera', 'Gosho']), 0, 'You & Bobi win 2–1'],
    [team(['Ana'], true), team(['Vera', 'Gosho']), 1, 'Vera & Gosho win 1–2'],
  ] as const)('is said for %o and %o', (first, second, winner, text) => {
    const { who, count } = winText([first, second], sets, winner);

    expect(`${who} ${count}`).toBe(text);
  });
});
