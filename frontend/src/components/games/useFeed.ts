import { useCallback, useEffect, useRef, useState } from 'react';
import { listGames, type FeedFilter, type FeedItem, type FeedPage } from '@/lib/api';

interface FeedState {
  /** Null until the first page has arrived. */
  items: FeedItem[] | null;
  hasNext: boolean;
  isLoading: boolean;
  error?: unknown;
}

const FIRST_LOAD: FeedState = { items: null, hasNext: false, isLoading: true };

// Games come and go between two pages, so a page can repeat one that is already listed.
function append(state: FeedState, page: FeedPage): FeedState {
  const listed = state.items ?? [];
  const known = new Set(listed.map((game) => game.id));
  const added = page.items.filter((game) => !known.has(game.id));
  return { items: [...listed, ...added], hasNext: page.hasNext, isLoading: false };
}

/** Which page to ask for next. */
function createCursor() {
  let next = 0;
  let last = 0;
  return {
    next: () => next,
    arrived: (page: number) => {
      last = page;
      next = page + 1;
    },
    // A game that filled up leaves the server's list and moves the rest up.
    reread: () => {
      next = last;
    },
  };
}

function usePages(request: FeedFilter) {
  const [state, setState] = useState(FIRST_LOAD);
  const [cursor] = useState(createCursor);
  const isBusy = useRef(false);
  const loadMore = useCallback(async () => {
    if (isBusy.current) return;
    isBusy.current = true;
    setState((old) => ({ ...old, isLoading: true, error: undefined }));
    try {
      const page = await listGames({ ...request, page: cursor.next() });
      cursor.arrived(page.page);
      setState((old) => append(old, page));
    } catch (error) {
      setState((old) => ({ ...old, isLoading: false, error }));
    } finally {
      isBusy.current = false;
    }
  }, [request, cursor]);
  return { state, setState, loadMore, reread: cursor.reread };
}

/** The games for one set of filters, a page at a time. `request` must not change. */
export function useFeed(request: FeedFilter) {
  const { state, setState, loadMore, reread } = usePages(request);
  useEffect(() => {
    void loadMore();
  }, [loadMore]);
  const markJoined = (id: number) => {
    const join = (game: FeedItem) => (game.id === id ? { ...game, joined: true } : game);
    setState((old) => ({ ...old, items: old.items?.map(join) ?? null }));
  };
  return { ...state, loadMore, reread, markJoined };
}
