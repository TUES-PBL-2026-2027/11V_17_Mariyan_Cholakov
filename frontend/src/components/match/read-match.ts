import { ApiError, getGame, getMatch } from '@/lib/api';
import type { LoadedMatch } from './MatchView';

async function readClub(gameId: number | null): Promise<string | null> {
  if (gameId === null) return null;
  // The club is an extra: a group member who did not play may not read the game. A refusal costs
  // only that; anything else is a fault and goes on.
  const game = await getGame(gameId).catch((error: unknown) => {
    if (error instanceof ApiError) return null;
    throw error;
  });
  return game?.clubName ?? null;
}

export async function readMatch(id: number): Promise<LoadedMatch> {
  const match = await getMatch(id);
  return { match, club: await readClub(match.gamePostId) };
}
