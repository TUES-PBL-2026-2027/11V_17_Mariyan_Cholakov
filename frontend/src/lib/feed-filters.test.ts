import { describe, expect, it } from 'vitest';
import { filterQuery, NO_FILTERS, readFilters, toFeedFilter } from './feed-filters';

const read = (query: string) => readFilters(new URLSearchParams(query));

describe('filters in the address', () => {
  it('reads back what it wrote', () => {
    const filters = {
      levelMin: 3.5,
      levelMax: 4.5,
      date: 'weekend',
      distance: 10,
      reliability: 80,
    } as const;

    expect(read(filterQuery(filters))).toEqual(filters);
  });

  it.each([
    'level=4',
    'levelMin=1&levelMax=9',
    'date=someday&reliability=85',
    'levelMin=abc',
    'distance=7',
  ])('ignores %s', (query) => {
    expect(read(query)).toEqual(NO_FILTERS);
  });

  it('drops a range that is upside down', () => {
    expect(read('levelMin=4.5&levelMax=3')).toEqual(NO_FILTERS);
  });
});

describe('the request for the filters', () => {
  // A Friday in Sofia.
  const FRIDAY = new Date('2026-11-27T10:00:00Z');
  const sunday = new Date('2026-11-29T10:00:00Z');

  it('asks for nothing when no filter is set', () => {
    expect(toFeedFilter(NO_FILTERS, FRIDAY)).toEqual({});
  });

  it('sends the distance and the reliability', () => {
    const filters = { ...NO_FILTERS, distance: 10, reliability: 80 };

    expect(toFeedFilter(filters, FRIDAY)).toEqual({ maxDistanceKm: 10, minReliability: 80 });
  });

  it.each([
    ['today', FRIDAY, '2026-11-26T22:00:00.000Z', '2026-11-27T21:59:59.999Z'],
    ['tomorrow', FRIDAY, '2026-11-27T22:00:00.000Z', '2026-11-28T21:59:59.999Z'],
    ['weekend', FRIDAY, '2026-11-27T22:00:00.000Z', '2026-11-29T21:59:59.999Z'],
    ['weekend', sunday, '2026-11-28T22:00:00.000Z', '2026-11-29T21:59:59.999Z'],
    ['week', FRIDAY, '2026-11-26T22:00:00.000Z', '2026-12-03T21:59:59.999Z'],
  ] as const)('bounds %s from %s', (date, now, from, to) => {
    expect(toFeedFilter({ ...NO_FILTERS, date }, now)).toEqual({ from, to });
  });
});
