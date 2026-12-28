import type { FeedFilter } from './api';
import { NTRP_LEVELS, NTRP_MAX, NTRP_MIN } from './limits';
import { addDays, dayEnd, dayOf, dayStart, weekdayOf } from './sofia-time';

export const DATE_CHOICES = ['today', 'tomorrow', 'weekend', 'week'] as const;
export const DISTANCE_CHOICES = [5, 10, 20] as const;
export const RELIABILITY_CHOICES = [70, 80, 90] as const;

const SATURDAY = 6;
const SUNDAY = 0;
const DAYS_IN_WEEK = 7;

export type DateChoice = (typeof DATE_CHOICES)[number];

/** The filters as the player sees them. The full range of levels means no level filter. */
export interface FeedFilters {
  levelMin: number;
  levelMax: number;
  date: DateChoice | null;
  /** In kilometres from the centre of the player's district. Null is the whole city. */
  distance: number | null;
  reliability: number | null;
}

export const NO_FILTERS: FeedFilters = {
  levelMin: NTRP_MIN,
  levelMax: NTRP_MAX,
  date: null,
  distance: null,
  reliability: null,
};

export function hasLevelFilter({ levelMin, levelMax }: FeedFilters): boolean {
  return levelMin !== NTRP_MIN || levelMax !== NTRP_MAX;
}

export function oneOf<Value>(choices: readonly Value[], text: string | null): Value | null {
  return choices.find((choice) => String(choice) === text) ?? null;
}

function readLevels(params: Pick<URLSearchParams, 'get'>) {
  const levelMin: number = oneOf(NTRP_LEVELS, params.get('levelMin')) ?? NTRP_MIN;
  const levelMax: number = oneOf(NTRP_LEVELS, params.get('levelMax')) ?? NTRP_MAX;
  if (levelMin > levelMax) return { levelMin: NTRP_MIN, levelMax: NTRP_MAX };
  return { levelMin, levelMax };
}

/** Anyone can type an address, so whatever isn't one of the choices is left out. */
export function readFilters(params: Pick<URLSearchParams, 'get'>): FeedFilters {
  return {
    ...readLevels(params),
    date: oneOf(DATE_CHOICES, params.get('date')),
    distance: oneOf(DISTANCE_CHOICES, params.get('distance')),
    reliability: oneOf(RELIABILITY_CHOICES, params.get('reliability')),
  };
}

/** The query string that keeps the filters in the address, empty when none is set. */
export function filterQuery(filters: FeedFilters): string {
  const { levelMin, levelMax, date, distance, reliability } = filters;
  const query = new URLSearchParams();
  if (levelMin !== NTRP_MIN) query.set('levelMin', String(levelMin));
  if (levelMax !== NTRP_MAX) query.set('levelMax', String(levelMax));
  if (date) query.set('date', date);
  if (distance) query.set('distance', String(distance));
  if (reliability) query.set('reliability', String(reliability));
  return query.toString();
}

// On a Sunday the weekend is what is left of it, not the one a week away.
function weekendDays(today: string): [string, string] {
  if (weekdayOf(today) === SUNDAY) return [today, today];
  const saturday = addDays(today, SATURDAY - weekdayOf(today));
  return [saturday, addDays(saturday, 1)];
}

function daysOf(choice: DateChoice, today: string): [string, string] {
  if (choice === 'today') return [today, today];
  if (choice === 'tomorrow') return [addDays(today, 1), addDays(today, 1)];
  if (choice === 'weekend') return weekendDays(today);
  return [today, addDays(today, DAYS_IN_WEEK - 1)];
}

function dateRange(choice: DateChoice | null, now: Date): Pick<FeedFilter, 'from' | 'to'> {
  if (!choice) return {};
  const [first, last] = daysOf(choice, dayOf(now));
  return { from: dayStart(first).toISOString(), to: dayEnd(last).toISOString() };
}

export function toFeedFilter(filters: FeedFilters, now: Date): FeedFilter {
  const { levelMin, levelMax, date, distance, reliability } = filters;
  return {
    ...(hasLevelFilter(filters) && { levelMin, levelMax }),
    ...dateRange(date, now),
    ...(distance && { maxDistanceKm: distance }),
    ...(reliability && { minReliability: reliability }),
  };
}
