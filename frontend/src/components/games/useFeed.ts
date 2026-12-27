import { useCallback } from 'react';
import { listGames, type FeedFilter, type FeedItem } from '@/lib/api';
import { usePagedList } from '@/lib/usePagedList';

const idOf = (game: FeedItem) => game.id;

/** The games for one set of filters, a page at a time. `request` must not change. */
export function useFeed(request: FeedFilter) {
  const fetchPage = useCallback((page: number) => listGames({ ...request, page }), [request]);
  const { update, ...list } = usePagedList(fetchPage, idOf);
  const markJoined = (id: number) =>
    update((game) => (game.id === id ? { ...game, joined: true } : game));
  return { ...list, markJoined };
}
