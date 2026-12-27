import type { PublicGame } from './api';

/** What a share link leads to; only an open game can still be joined. */
export type ShareState = 'open' | 'full' | 'started' | 'cancelled';

export function shareState(game: PublicGame, now: Date): ShareState {
  if (game.status === 'CANCELLED') return 'cancelled';
  // A game that has started keeps its status, so only the time tells.
  if (new Date(game.startsAt) <= now) return 'started';
  return game.status === 'FULL' ? 'full' : 'open';
}
