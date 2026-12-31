import { addDays, dayOf, instantAt, weekdayOf } from '@/lib/sofia-time';

/* A start time is kept as minutes after midnight on Sofia's clocks. */

// Courts are booked on the hour or the half hour.
const START_STEP = 30;
const FIRST_START = 6 * 60;
const LAST_START = 23 * 60;
const MAX_DAYS_AHEAD = 30;
const DAY_MS = 86_400_000;

export const GAME_LENGTHS = [60, 120, 180] as const;

const AFTERNOON_FROM = 12 * 60;
const EVENING_FROM = 17 * 60;
const DAYS_IN_WEEK = 7;
const MONDAY = 1;
// From the first of a month, this many days later is always in the next one.
const PAST_MONTH_END = 31;
const MONTH_LENGTH_IN_TEXT = 'YYYY-MM'.length;

const START_TIMES = Array.from(
  { length: (LAST_START - FIRST_START) / START_STEP + 1 },
  (_, index) => FIRST_START + index * START_STEP,
);

const latestStart = (now: Date) => new Date(now.getTime() + MAX_DAYS_AHEAD * DAY_MS);

export function startTimes(day: string, now: Date): number[] {
  const latest = latestStart(now);
  return START_TIMES.filter((minutes) => {
    const start = instantAt(day, minutes);
    return start > now && start <= latest;
  });
}

/** The days that still have a time to start at. */
export function offeredDays(now: Date): string[] {
  const today = dayOf(now);
  const latest = latestStart(now);
  return Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, index) => addDays(today, index)).filter(
    (day) => instantAt(day, LAST_START) > now && instantAt(day, FIRST_START) <= latest,
  );
}

/** The same time of day on another day, or that day's first time when it is not offered. */
export function timeOn(day: string, minutes: number, now: Date): number {
  const offered = startTimes(day, now);
  return offered.includes(minutes) ? minutes : (offered[0] ?? minutes);
}

export const monthOf = (day: string) => day.slice(0, MONTH_LENGTH_IN_TEXT);

export function monthAfter(month: string): string {
  return monthOf(addDays(`${month}-01`, PAST_MONTH_END));
}

export function monthBefore(month: string): string {
  return monthOf(addDays(`${month}-01`, -1));
}

export function monthDays(month: string): string[] {
  const first = `${month}-01`;
  return Array.from({ length: PAST_MONTH_END }, (_, index) => addDays(first, index)).filter(
    (day) => monthOf(day) === month,
  );
}

/** The column of a day in a week that starts on Monday, counted from 1. */
export function weekColumn(day: string): number {
  return ((weekdayOf(day) - MONDAY + DAYS_IN_WEEK) % DAYS_IN_WEEK) + 1;
}

export function partsOfDay(times: number[]) {
  return {
    morning: times.filter((minutes) => minutes < AFTERNOON_FROM),
    afternoon: times.filter((minutes) => minutes >= AFTERNOON_FROM && minutes < EVENING_FROM),
    evening: times.filter((minutes) => minutes >= EVENING_FROM),
  };
}
