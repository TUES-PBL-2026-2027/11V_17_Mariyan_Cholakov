import { useCallback } from 'react';
import { getPlayer, getRankings, getRatingHistory } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { readRecent } from './recent';

// Only the reader's own place is wanted, not the board it comes with.
const readRankings = () => getRankings({ scope: 'city', page: 0, size: 1 });

/** Each part is read on its own, so that one failure costs only what needs it. */
export function useProfilePage(playerId: number) {
  const readPlayer = useCallback(() => getPlayer(playerId), [playerId]);
  const readHistory = useCallback(() => getRatingHistory(playerId), [playerId]);
  const player = useLoad(readPlayer);
  const ranking = useLoad(readRankings);
  const matches = useLoad(readRecent);
  const history = useLoad(readHistory);
  // A rank that can't be read is left out; nothing else waits for it.
  const loaded = ranking.result;
  const rank = loaded && 'value' in loaded ? (loaded.value.me?.position ?? null) : null;
  return { player, rank, matches, history };
}
