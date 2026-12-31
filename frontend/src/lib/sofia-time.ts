import { t } from './messages';

/*
 * Games are played in Sofia, so every time and day is Sofia's, wherever the device is.
 * A day is written as "2026-11-24".
 */
const TIME_ZONE = 'Europe/Sofia';
const DAY_LENGTH_IN_TEXT = 'YYYY-MM-DD'.length;
const YEAR_LENGTH_IN_TEXT = 'YYYY'.length;
const MINUTE = 60_000;

const WALL_CLOCK = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
// A day has no time zone of its own, so it is read as the UTC midnight it was made from.
const WEEKDAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long' });
const SHORT_WEEKDAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short' });
const DATE = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const MONTH = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' });

function wallClock(instant: Date) {
  const parts = WALL_CLOCK.formatToParts(instant);
  const part = (name: Intl.DateTimeFormatPartTypes) =>
    parts.find(({ type }) => type === name)?.value ?? '';
  return {
    year: part('year'),
    month: part('month'),
    day: part('day'),
    hour: part('hour'),
    minute: part('minute'),
    second: part('second'),
  };
}

/** How far Sofia's clocks are ahead of UTC at that moment, in milliseconds. */
function offsetAt(instant: number): number {
  const { year, month, day, hour, minute, second } = wallClock(new Date(instant));
  const shown = Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
  return shown - instant;
}

const utcMidnight = (day: string) => new Date(`${day}T00:00:00Z`);

export function timeText(instant: string | Date): string {
  const { hour, minute } = wallClock(new Date(instant));
  return `${hour}:${minute}`;
}

export function dayOf(instant: string | Date): string {
  const { year, month, day } = wallClock(new Date(instant));
  return `${year}-${month}-${day}`;
}

export function addDays(day: string, count: number): string {
  const date = utcMidnight(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, DAY_LENGTH_IN_TEXT);
}

/** 0 is Sunday, as for a Date. */
export function weekdayOf(day: string): number {
  return utcMidnight(day).getUTCDay();
}

/** The moment Sofia's clocks show that many minutes after midnight on that day. */
export function instantAt(day: string, minutes: number): Date {
  const shown = utcMidnight(day).getTime() + minutes * MINUTE;
  // The clocks may change between UTC's moment and Sofia's, so the offset is read again near it.
  const guess = shown - offsetAt(shown);
  return new Date(shown - offsetAt(guess));
}

export function dayStart(day: string): Date {
  return instantAt(day, 0);
}

/** The last millisecond of the day. */
export function dayEnd(day: string): Date {
  return new Date(dayStart(addDays(day, 1)).getTime() - 1);
}

export function dayTitle(day: string, now: Date): string {
  const today = dayOf(now);
  if (day === today) return t('days.today');
  if (day === addDays(today, 1)) return t('days.tomorrow');
  return WEEKDAY.format(utcMidnight(day));
}

export function dateText(day: string): string {
  return DATE.format(utcMidnight(day));
}

/** The day, with its year only when that isn't the current one. */
export function pastDateText(instant: string, now: Date): string {
  const day = dayOf(instant);
  const year = day.slice(0, YEAR_LENGTH_IN_TEXT);
  if (dayOf(now).startsWith(year)) return dateText(day);
  return t('days.withYear', { date: dateText(day), year });
}

/** A month is written as "2026-11". */
export function monthText(month: string): string {
  return MONTH.format(utcMidnight(`${month}-01`));
}

export function shortWeekday(day: string): string {
  return SHORT_WEEKDAY.format(utcMidnight(day));
}
