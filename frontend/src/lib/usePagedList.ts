import { useCallback, useEffect, useRef, useState } from 'react';

export interface Page<Item> {
  items: Item[];
  page: number;
  hasNext: boolean;
}

interface ListState<Item, Answer> {
  /** Null until the first page has arrived. */
  items: Item[] | null;
  /** The last answer, for what it says beside its items. */
  latest: Answer | null;
  hasNext: boolean;
  isLoading: boolean;
  error?: unknown;
}

const FIRST_LOAD = { items: null, latest: null, hasNext: false, isLoading: true };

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
    // Something that left the server's list moves the rest up.
    reread: () => {
      next = last;
    },
  };
}

// Things come and go between two pages, so a page can repeat one that is already listed.
function append<Item, Answer extends Page<Item>>(
  state: ListState<Item, Answer>,
  answer: Answer,
  keyOf: (item: Item) => number,
): ListState<Item, Answer> {
  const listed = state.items ?? [];
  const known = new Set(listed.map(keyOf));
  const added = answer.items.filter((item) => !known.has(keyOf(item)));
  const items = [...listed, ...added];
  return { items, latest: answer, hasNext: answer.hasNext, isLoading: false };
}

const startLoading = <Item, Answer>(state: ListState<Item, Answer>) => ({
  ...state,
  isLoading: true,
  error: undefined,
});

/** Drops a call made while the last one is still running. */
function useOneAtATime() {
  const isBusy = useRef(false);
  return useCallback(async (run: () => Promise<void>) => {
    if (isBusy.current) return;
    isBusy.current = true;
    try {
      await run();
    } finally {
      isBusy.current = false;
    }
  }, []);
}

/** The pages asked for so far, and the way to ask for the next one. */
function usePages<Item, Answer extends Page<Item>>(
  fetchPage: (page: number) => Promise<Answer>,
  keyOf: (item: Item) => number,
) {
  const [state, setState] = useState<ListState<Item, Answer>>(FIRST_LOAD);
  const [cursor] = useState(createCursor);
  const once = useOneAtATime();
  const read = useCallback(async () => {
    setState(startLoading);
    try {
      const answer = await fetchPage(cursor.next());
      cursor.arrived(answer.page);
      setState((old) => append(old, answer, keyOf));
    } catch (error) {
      setState((old) => ({ ...old, isLoading: false, error }));
    }
  }, [fetchPage, keyOf, cursor]);
  const loadMore = useCallback(() => once(read), [once, read]);
  return { state, setState, loadMore, reread: cursor.reread };
}

/** A list that arrives a page at a time. Neither function may change between renders. */
export function usePagedList<Item, Answer extends Page<Item>>(
  fetchPage: (page: number) => Promise<Answer>,
  keyOf: (item: Item) => number,
) {
  const { state, setState, loadMore, reread } = usePages(fetchPage, keyOf);
  useEffect(() => {
    void loadMore();
  }, [loadMore]);
  const update = (change: (item: Item) => Item) =>
    setState((old) => ({ ...old, items: old.items?.map(change) ?? null }));
  return { ...state, loadMore, reread, update };
}
