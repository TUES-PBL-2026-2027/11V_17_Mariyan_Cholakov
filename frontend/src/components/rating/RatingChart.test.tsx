import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RatingHistory } from '@/lib/api';
import { RatingChart } from './RatingChart';

// Ratings before the first match and after each one.
function historyOf(ratings: number[], year = 2026): RatingHistory {
  const entries = ratings.slice(1).map((ratingAfter, index) => {
    const ratingBefore = ratings[index] ?? 0;
    return {
      matchId: index + 1,
      ratingBefore,
      ratingAfter,
      change: ratingAfter - ratingBefore,
      ratedAt: `${year}-09-${12 + index}T10:00:00Z`,
    };
  });
  return {
    rating: ratings.at(-1) ?? 0,
    deviation: 80,
    ratedMatches: entries.length,
    provisional: false,
    entries,
  };
}

const RISING = historyOf([1540, 1570.4, 1630.2, 1642.3]);

const slider = () => screen.getByRole('slider');
const press = (key: string) => fireEvent.keyDown(slider(), { key });
const valueText = () => slider().getAttribute('aria-valuetext');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
});

afterEach(() => vi.useRealTimers());

describe('RatingChart', () => {
  it('says how far the rating came and sums up the line', () => {
    render(<RatingChart history={RISING} />);

    expect(screen.getByRole('heading', { name: 'Rating' })).toBeInTheDocument();
    expect(screen.getByText('+102 since 12 Sept')).toBeInTheDocument();
    expect(slider()).toHaveAccessibleName('Your rating rose from 1540 to 1642 over 3 matches');
    expect(valueText()).toBe('1642 · 14 Sept, +12');
  });

  it('walks the points with the keyboard and lets go on leaving', () => {
    render(<RatingChart history={RISING} />);

    press('ArrowLeft');
    expect(screen.getByText('1630 · 13 Sept, +60')).toBeInTheDocument();
    press('Home');
    press('ArrowLeft');
    expect(screen.getByText('1540 · starting rating')).toBeInTheDocument();
    press('End');
    expect(screen.getByText('1642 · 14 Sept, +12')).toBeInTheDocument();
    fireEvent.blur(slider());

    expect(screen.getByText('+102 since 12 Sept')).toBeInTheDocument();
  });

  it('snaps to the point nearest the pointer', () => {
    render(<RatingChart history={RISING} />);
    slider().getBoundingClientRect = () => ({ left: 100, width: 300 }) as DOMRect;

    fireEvent(slider(), new MouseEvent('pointermove', { bubbles: true, clientX: 210 }));
    expect(screen.getByText('1570 · 12 Sept, +30')).toBeInTheDocument();
    fireEvent.pointerLeave(slider());

    expect(screen.getByText('+102 since 12 Sept')).toBeInTheDocument();
  });

  it.each([
    [[1600, 1580], 'Your rating fell from 1600 to 1580 over 1 match', '−20 since 12 Sept'],
    [
      [1600, 1620, 1600],
      'Your rating is 1600, the same as 2 matches ago',
      'No change since 12 Sept',
    ],
  ])('describes %j', (ratings, name, since) => {
    render(<RatingChart history={historyOf(ratings)} />);

    expect(slider()).toHaveAccessibleName(name);
    expect(screen.getByText(since)).toBeInTheDocument();
  });

  it('adds the year to a date of another year', () => {
    render(<RatingChart history={historyOf([1500, 1520], 2025)} />);

    expect(screen.getByText('+20 since 12 Sept 2025')).toBeInTheDocument();
  });

  it.each([
    ['is provisional', { ...RISING, provisional: true }],
    ['has no rated match', { ...RISING, entries: [] }],
  ])('only says when the chart starts while the player %s', (_, history) => {
    render(<RatingChart history={history} />);

    expect(screen.getByText('Your chart starts after 3 rated matches.')).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });
});
