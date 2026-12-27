import { ApiError } from './api';

/** What a refused join says about the game: whether it can still be tried, and if not, why. */
export type JoinEffect = 'open' | 'joined' | 'full' | 'closed';

const NOT_FOUND_STATUS = 404;

// Every refusal is a 409, so only the server's sentence tells them apart.
const EFFECTS = new Map<string, JoinEffect>([
  ['You have already joined this game', 'joined'],
  ['This game is full', 'full'],
  ['This game was cancelled', 'closed'],
  ['This game has already started', 'closed'],
]);

export function joinEffect(error: unknown): JoinEffect {
  if (!(error instanceof ApiError)) return 'open';
  if (error.status === NOT_FOUND_STATUS) return 'closed';
  return EFFECTS.get(error.detail ?? '') ?? 'open';
}
