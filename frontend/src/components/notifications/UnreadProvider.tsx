'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { listNotifications } from '@/lib/api';
import { useOnReturn } from '@/lib/useOnReturn';

interface Unread {
  count: number;
  /** Goes up when the player comes back to more unread notifications than before. */
  arrivals: number;
}

interface UnreadValue extends Unread {
  setCount: (count: number) => void;
  countOneRead: () => void;
}

const UnreadContext = createContext<UnreadValue | null>(null);

function received(old: Unread, count: number, isReturn: boolean): Unread {
  const hasMore = isReturn && count > old.count;
  return { count, arrivals: hasMore ? old.arrivals + 1 : old.arrivals };
}

function useUnreadState(): UnreadValue {
  const [unread, setUnread] = useState<Unread>({ count: 0, arrivals: 0 });
  // Counts the local changes, so that an answer asked for before one is dropped.
  const version = useRef(0);
  const change = useCallback((to: (count: number) => number) => {
    version.current += 1;
    setUnread((old) => ({ ...old, count: Math.max(0, to(old.count)) }));
  }, []);
  const read = useCallback((isReturn: boolean) => {
    const asked = version.current;
    return listNotifications({ size: 1 }).then(
      ({ unreadCount }) => {
        if (asked !== version.current) return;
        setUnread((old) => received(old, unreadCount, isReturn));
      },
      // Only the badge depends on this, so the last known count stays.
      () => {},
    );
  }, []);
  useEffect(() => {
    void read(false);
  }, [read]);
  useOnReturn(useCallback(() => read(true), [read]));
  const setCount = useCallback((count: number) => change(() => count), [change]);
  const countOneRead = useCallback(() => change((count) => count - 1), [change]);
  return { ...unread, setCount, countOneRead };
}

/** How many notifications are unread, for the bell and the list alike. */
export function UnreadProvider({ children }: { children: ReactNode }) {
  return <UnreadContext value={useUnreadState()}>{children}</UnreadContext>;
}

export function useUnread(): UnreadValue {
  const unread = useContext(UnreadContext);
  if (!unread) throw new Error('The unread count is only known under its provider');
  return unread;
}
