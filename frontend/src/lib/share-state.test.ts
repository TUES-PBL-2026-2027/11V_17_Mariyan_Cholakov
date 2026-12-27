import { describe, expect, it } from 'vitest';
import type { PublicGame } from './api';
import { shareState } from './share-state';

const NOW = new Date('2026-11-24T12:00:00Z');

function game(more: Partial<PublicGame> = {}): PublicGame {
  return {
    startsAt: '2026-11-24T16:00:00Z',
    endsAt: '2026-11-24T17:00:00Z',
    clubName: 'Borovo',
    format: 'SINGLES',
    levelMin: 3.5,
    levelMax: 4,
    freeSpots: 1,
    status: 'OPEN',
    ...more,
  };
}

describe('shareState', () => {
  it.each([
    ['open', {}],
    ['full', { status: 'FULL' }],
    ['cancelled', { status: 'CANCELLED' }],
    ['started', { startsAt: NOW.toISOString() }],
    ['started', { status: 'FULL', startsAt: '2026-11-24T11:00:00Z' }],
    ['cancelled', { status: 'CANCELLED', startsAt: '2026-11-24T11:00:00Z' }],
  ] as const)('is %s for %o', (state, more) => {
    expect(shareState(game(more), NOW)).toBe(state);
  });
});
