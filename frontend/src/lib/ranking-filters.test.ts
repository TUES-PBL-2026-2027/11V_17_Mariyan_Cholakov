import { describe, expect, it } from 'vitest';
import { rankingQuery, readRankingFilters, type RankingFilters } from './ranking-filters';

const read = (query: string) => readRankingFilters(new URLSearchParams(query));
const NONE: RankingFilters = { tab: 'city', age: null, district: null, group: null };

describe('readRankingFilters', () => {
  it('is the whole city when the address says nothing', () => {
    expect(read('')).toEqual(NONE);
  });

  it('reads every filter, whichever tab is shown', () => {
    const filters = read('scope=group&age=45&district=3&group=8');

    expect(filters).toEqual({ tab: 'group', age: 45, district: 3, group: 8 });
  });

  it.each([
    'scope=age',
    'scope=club',
    'age=40',
    'age=035',
    'district=0',
    'district=-2',
    'district=1.5',
    'group=abc',
    'group=9007199254740993',
  ])('drops "%s"', (query) => {
    expect(read(query)).toEqual(NONE);
  });
});

describe('rankingQuery', () => {
  it('leaves the city and unset filters out', () => {
    expect(rankingQuery(NONE)).toBe('');
  });

  it('keeps the other tabs choices in the address', () => {
    const query = rankingQuery({ tab: 'district', age: 35, district: 3, group: 8 });

    expect(query).toBe('scope=district&age=35&district=3&group=8');
  });
});
