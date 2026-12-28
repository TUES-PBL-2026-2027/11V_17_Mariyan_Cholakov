import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import type { PlayerPage } from '@/lib/api';
import { RatingHelp } from './RatingHelp';

// jsdom has no modal dialogs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});

const PLAYER: PlayerPage = {
  id: 1,
  displayName: 'Elena V.',
  ntrp: 3.5,
  districtName: 'Lozenets',
  reliability: 96,
  rating: 1642.4,
  provisional: false,
  ratedMatches: 12,
  levelProgress: { level: 4, nextLevel: 4.5, percent: 70 },
  unagreedMatches: 0,
  headToHead: null,
};

function open(player: PlayerPage = PLAYER, rank: number | null = 38) {
  render(<RatingHelp player={player} rank={rank} />);
  fireEvent.click(screen.getByRole('button', { name: 'How ratings work' }));
}

const headings = () =>
  screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);

describe('RatingHelp', () => {
  it('opens a sheet about the reader’s own numbers and closes it', () => {
    open();

    expect(screen.getByRole('dialog', { name: 'How your rating works' })).toBeInTheDocument();
    expect(headings()).toEqual([
      'Rating · 1642',
      'Level · NTRP 4.0',
      'Rank · #38',
      'Reliability · 96%',
      'New players',
      'Confirming scores',
    ]);
    expect(screen.getByText(/70% to 4\.5 is how far you are/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('leaves out the level and the rank a player does not have yet', () => {
    open({ ...PLAYER, provisional: true, levelProgress: null }, null);

    expect(headings()).toEqual([
      'Rating · 1642',
      'Reliability · 96%',
      'New players',
      'Confirming scores',
    ]);
  });

  it('says nothing about a next level at the top one', () => {
    open({ ...PLAYER, levelProgress: { level: 5, nextLevel: null, percent: 100 } });

    expect(screen.getByText(/common tennis scale from 2\.5 to 5\.0/)).toBeInTheDocument();
    expect(screen.queryByText(/next level/)).not.toBeInTheDocument();
  });
});
