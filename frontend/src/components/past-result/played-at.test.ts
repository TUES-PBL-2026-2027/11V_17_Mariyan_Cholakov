import { describe, expect, it } from 'vitest';
import { dayProblem, dayRange, playedAt } from './played-at';

const HOUR_MS = 60 * 60 * 1000;
// How far back the backend takes a result, counted from when it arrives.
const BACKEND_LIMIT_MS = 365 * 24 * HOUR_MS;

// Winter time: Sofia is two hours ahead of UTC.
const MORNING = new Date('2026-12-28T07:00:00Z');
const AFTERNOON = new Date('2026-12-28T13:00:00Z');

describe('playedAt', () => {
  it('sends noon in Sofia once the day has had its noon', () => {
    expect(playedAt('2026-12-28', AFTERNOON)).toBe('2026-12-28T10:00:00.000Z');
    expect(playedAt('2026-12-20', MORNING)).toBe('2026-12-20T10:00:00.000Z');
  });

  it('sends the start of today while noon is still ahead', () => {
    expect(playedAt('2026-12-28', MORNING)).toBe('2026-12-27T22:00:00.000Z');
  });

  it.each([
    ['2026-03-28', '2026-03-28T10:00:00.000Z'],
    ['2026-03-30', '2026-03-30T09:00:00.000Z'],
    ['2026-10-24', '2026-10-24T09:00:00.000Z'],
    ['2026-10-26', '2026-10-26T10:00:00.000Z'],
  ])('sends Sofia noon of %s, on either side of a clock change', (day, expected) => {
    expect(playedAt(day, AFTERNOON)).toBe(expected);
  });
});

describe('dayProblem', () => {
  it('takes today and the oldest day offered', () => {
    expect(dayRange(AFTERNOON)).toEqual({ min: '2025-12-29', max: '2026-12-28' });
    expect(dayProblem('2026-12-28', MORNING)).toBeNull();
    expect(dayProblem('2025-12-29', AFTERNOON)).toBeNull();
  });

  it.each([
    ['', 'Choose the day it was played.'],
    ['2025-12-28', 'Pick a day in the last year.'],
    ['0002-05-01', 'Pick a day in the last year.'],
    ['2026-12-29', "That day hasn't come yet."],
  ])('refuses "%s"', (day, expected) => {
    expect(dayProblem(day, AFTERNOON)).toBe(expected);
  });

  it('goes by the day in Sofia, not in UTC', () => {
    const justPastMidnight = new Date('2026-12-28T22:30:00Z');

    expect(dayRange(justPastMidnight).max).toBe('2026-12-29');
  });

  it.each(['2026-12-28T21:59:59Z', '2026-06-15T20:59:59Z', '2026-03-29T20:59:59Z'])(
    'offers no day the backend would refuse, sent as late as %s',
    (sent) => {
      const now = new Date(sent);

      const moment = new Date(playedAt(dayRange(now).min, now));

      expect(now.getTime() - moment.getTime()).toBeLessThan(BACKEND_LIMIT_MS);
    },
  );
});
