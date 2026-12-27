import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addDays,
  dateText,
  dayEnd,
  dayOf,
  dayStart,
  dayTitle,
  instantAt,
  timeText,
} from './sofia-time';

const HOUR = 3_600_000;

afterEach(() => vi.unstubAllEnvs());

describe('Sofia time', () => {
  it('shows the clock and the day of Sofia when UTC is still on the day before', () => {
    const instant = '2026-11-24T22:30:00Z';

    expect(timeText(instant)).toBe('00:30');
    expect(dayOf(instant)).toBe('2026-11-25');
    expect(dateText(dayOf(instant))).toBe('25 Nov');
  });

  it('shows the same on a device in another zone', () => {
    vi.stubEnv('TZ', 'America/Los_Angeles');
    expect(new Date('2026-11-24T12:00:00Z').getHours()).toBe(4);

    expect(timeText('2026-11-24T16:00:00Z')).toBe('18:00');
    expect(dayStart('2026-11-24').toISOString()).toBe('2026-11-23T22:00:00.000Z');
  });

  it.each([
    ['the clocks go forward', '2027-03-28', '2027-03-27T22:00:00.000Z', 23],
    ['the clocks go back', '2027-10-31', '2027-10-30T21:00:00.000Z', 25],
  ])('bounds the day on which %s', (_, day, start, hours) => {
    const length = dayEnd(day).getTime() + 1 - dayStart(day).getTime();

    expect(dayStart(day).toISOString()).toBe(start);
    expect(length / HOUR).toBe(hours);
  });

  it.each([
    ['a normal day', '2026-11-24', '2026-11-24T16:00:00.000Z'],
    ['the day the clocks go back', '2026-10-25', '2026-10-25T16:00:00.000Z'],
    ['the day the clocks go forward', '2027-03-28', '2027-03-28T15:00:00.000Z'],
  ])('finds 18:00 in Sofia on %s', (_, day, instant) => {
    const found = instantAt(day, 18 * 60);

    expect(found.toISOString()).toBe(instant);
    expect([dayOf(found), timeText(found)]).toEqual([day, '18:00']);
  });

  it('counts days across the end of a month', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it.each([
    ['2026-11-23', 'Today'],
    ['2026-11-24', 'Tomorrow'],
    ['2026-11-25', 'Wednesday'],
  ])('calls %s %s', (day, title) => {
    // Already the 23rd in Sofia.
    expect(dayTitle(day, new Date('2026-11-22T23:00:00Z'))).toBe(title);
  });
});
