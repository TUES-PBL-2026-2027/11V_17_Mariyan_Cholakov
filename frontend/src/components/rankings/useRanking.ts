import { useCallback } from 'react';
import { getRankings, type RankingEntry, type RankingQuery } from '@/lib/api';
import { usePagedList } from '@/lib/usePagedList';

export const RANKING_PAGE_SIZE = 20;

const playerOf = (entry: RankingEntry) => entry.userId;

/** One leaderboard, a page at a time, with the player's own line wherever it is. */
export function useRanking(scope: RankingQuery['scope'], key?: number) {
  const fetchPage = useCallback(
    async (page: number) => {
      const answer = await getRankings({ scope, key, page, size: RANKING_PAGE_SIZE });
      // The server counts nothing, so a full page may or may not have another behind it.
      const hasNext = answer.entries.length === answer.size;
      return { items: answer.entries, page: answer.page, hasNext, me: answer.me };
    },
    [scope, key],
  );
  const list = usePagedList(fetchPage, playerOf);
  return { ...list, me: list.latest?.me ?? null };
}
