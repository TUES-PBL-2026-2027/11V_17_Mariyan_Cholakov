import { ApiError, getGame, getMatch, getMatchTournament, type MatchDetails } from '@/lib/api';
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

async function readTournamentLink({ id, source }: MatchDetails) {
  if (source !== 'TOURNAMENT') return null;
  // Only a link: without an answer the screen goes without it.
  return getMatchTournament(id).catch((error: unknown) => {
    if (error instanceof ApiError) return null;
    throw error;
  });
}

export async function readMatch(id: number): Promise<LoadedMatch> {
  const match = await getMatch(id);
  const [club, tournament] = await Promise.all([
    readClub(match.gamePostId),
    readTournamentLink(match),
  ]);
  return { match, club, tournament };
}
