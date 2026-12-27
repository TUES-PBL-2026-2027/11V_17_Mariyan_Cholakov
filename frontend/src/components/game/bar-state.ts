import type { GameDetails } from '@/lib/api';

/** What the bar at the bottom offers the player. */
export type BarState = 'cancelled' | 'started' | 'author' | 'joined' | 'full' | 'join';

export function barState(game: GameDetails, playerId: number, now: Date): BarState {
  if (game.status === 'CANCELLED') return 'cancelled';
  if (new Date(game.startsAt) <= now) return 'started';
  if (game.authorId === playerId) return 'author';
  if (game.participants.some((player) => player.userId === playerId)) return 'joined';
  return game.status === 'FULL' ? 'full' : 'join';
}
