import { oneOf } from './feed-filters';
import { toId } from './route-id';

export const RANKING_TABS = ['city', 'district', 'group'] as const;
export const AGE_CHOICES = [35, 45, 55] as const;

export type RankingTab = (typeof RANKING_TABS)[number];

/** What the address says about the leaderboard. Each tab's choice is kept while on another. */
export interface RankingFilters {
  tab: RankingTab;
  /** Narrows the city to players from this age up. Null is all ages. */
  age: number | null;
  /** Null is the player's own district. */
  district: number | null;
  /** Null is the first of the player's groups. */
  group: number | null;
}

/** Anyone can type an address, so whatever can't be a choice is left out. */
export function readRankingFilters(params: Pick<URLSearchParams, 'get'>): RankingFilters {
  return {
    tab: oneOf(RANKING_TABS, params.get('scope')) ?? 'city',
    age: oneOf(AGE_CHOICES, params.get('age')),
    district: toId(params.get('district') ?? ''),
    group: toId(params.get('group') ?? ''),
  };
}

/** The query string that keeps the filters in the address, empty for the whole city. */
export function rankingQuery({ tab, age, district, group }: RankingFilters): string {
  const query = new URLSearchParams();
  if (tab !== 'city') query.set('scope', tab);
  if (age) query.set('age', String(age));
  if (district) query.set('district', String(district));
  if (group) query.set('group', String(group));
  return query.toString();
}
