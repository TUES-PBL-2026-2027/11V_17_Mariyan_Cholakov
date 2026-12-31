import { describe, expect, it } from 'vitest';
import { dayOf, instantAt, timeText } from '@/lib/sofia-time';
import {
  monthAfter,
  monthBefore,
  monthDays,
  offeredDays,
  partsOfDay,
  startTimes,
  timeOn,
  weekColumn,
} from './slots';

const at = (day: string, time: number) => instantAt(day, time);
const HOUR = 60;

describe('the times a game can start', () => {
  it('runs from 06:00 to 23:00 in half hours on a day ahead', () => {
    const times = startTimes('2026-11-25', at('2026-11-23', 12 * HOUR));

    expect(times).toHaveLength(35);
    expect([times[0], times[1], times.at(-1)]).toEqual([6 * HOUR, 6.5 * HOUR, 23 * HOUR]);
  });

  it('leaves out what has passed today', () => {
    const times = startTimes('2026-11-23', at('2026-11-23', 12 * HOUR));

    expect(times[0]).toBe(12.5 * HOUR);
  });

  it('stops 30 days from now to the minute', () => {
    const times = startTimes('2026-12-23', at('2026-11-23', 12 * HOUR));

    expect(times.at(-1)).toBe(12 * HOUR);
  });

  it.each(['2026-10-25', '2027-03-28'])('keeps the clock times on %s', (day) => {
    const times = startTimes(day, at('2026-10-20', 12 * HOUR)).concat(
      startTimes(day, at('2027-03-20', 12 * HOUR)),
    );

    const shown = times.map((minutes) => timeText(instantAt(day, minutes)));

    expect(shown[0]).toBe('06:00');
    expect(shown.at(-1)).toBe('23:00');
    expect(times.every((minutes) => dayOf(instantAt(day, minutes)) === day)).toBe(true);
  });

  it('drops today once its last time has passed', () => {
    const days = offeredDays(at('2026-11-23', 23.75 * HOUR));

    expect(days[0]).toBe('2026-11-24');
    expect(days.at(-1)).toBe('2026-12-23');
  });

  it('drops the 30th day while it is still too far for its first time', () => {
    const days = offeredDays(at('2026-11-23', 5 * HOUR));

    expect([days[0], days.at(-1)]).toEqual(['2026-11-23', '2026-12-22']);
  });

  it('keeps the time of day on another day, or takes its first', () => {
    const now = at('2026-11-23', 12 * HOUR);

    expect(timeOn('2026-11-23', 18 * HOUR, now)).toBe(18 * HOUR);
    expect(timeOn('2026-11-23', 7 * HOUR, now)).toBe(12.5 * HOUR);
  });
});

describe('the month of the calendar', () => {
  it('turns over the year, and knows a leap February', () => {
    expect(monthAfter('2026-12')).toBe('2027-01');
    expect(monthBefore('2027-01')).toBe('2026-12');
    expect(monthDays('2028-02')).toHaveLength(29);
  });

  it('counts its columns from Monday', () => {
    expect([weekColumn('2026-11-23'), weekColumn('2026-11-29')]).toEqual([1, 7]);
  });
});

describe('the parts of a day', () => {
  it('starts the afternoon at noon and the evening at five', () => {
    const times = [11.5, 12, 16.5, 17].map((hour) => hour * HOUR);

    expect(partsOfDay(times)).toEqual({
      morning: [11.5 * HOUR],
      afternoon: [12 * HOUR, 16.5 * HOUR],
      evening: [17 * HOUR],
    });
  });
});
