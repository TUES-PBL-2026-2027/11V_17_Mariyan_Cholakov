import { ApiError, getGame, getGroup, getMatch, NOT_FOUND_STATUS } from '@/lib/api';
import type { LoadedMatch } from './MatchView';

/** What the viewer may know of the match's group. */
export type GroupRead =
  | { kind: 'none' }
  | { kind: 'known'; name: string; isAdmin: boolean }
  /** Deleted, or the viewer is not in it: the server does not say which. */
  | { kind: 'gone' }
  | { kind: 'unknown' };

/** A refusal costs only the extra that was asked for; anything else is a fault and goes on. */
function refused(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  throw error;
}

export async function readGroup(groupId: number | null): Promise<GroupRead> {
  if (groupId === null) return { kind: 'none' };
  try {
    const group = await getGroup(groupId);
    return { kind: 'known', name: group.name, isAdmin: group.myRole === 'ADMIN' };
  } catch (error) {
    return { kind: refused(error).status === NOT_FOUND_STATUS ? 'gone' : 'unknown' };
  }
}

async function readClub(gameId: number | null): Promise<string | null> {
  if (gameId === null) return null;
  // The club is an extra: a group member who did not play may not read the game.
  const game = await getGame(gameId).catch((error: unknown) => {
    refused(error);
    return null;
  });
  return game?.clubName ?? null;
}

export async function readMatch(id: number): Promise<LoadedMatch> {
  const match = await getMatch(id);
  // Only a disputed score has anything to say about its group, or to be settled by its admin.
  const isDisputed = match.status === 'DISPUTED';
  const [club, group] = await Promise.all([
    readClub(match.gamePostId),
    isDisputed ? readGroup(match.groupId) : null,
  ]);
  return { match, club, group };
}
