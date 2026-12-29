import { useCallback, useState, type ReactNode } from 'react';
import { LoadError } from '@/components/LoadError';
import { MoreItems } from '@/components/MoreItems';
import type { FeedFilter } from '@/lib/api';
import { t } from '@/lib/messages';
import { dayOf } from '@/lib/sofia-time';
import { useOnReturn } from '@/lib/useOnReturn';
import { DayList } from './DayList';
import { FeedSkeleton } from './FeedSkeleton';
import { useFeed } from './useFeed';

interface GameFeedProps {
  /** What to ask the feed for, as seen from the moment the list is first shown. */
  toRequest: (now: Date) => FeedFilter;
  /** Takes the list's place when there is no game to show. */
  empty: ReactNode;
}

/** The moment the list counts its days from. It moves on only once that day is over. */
function useListTime() {
  const [now, setNow] = useState(() => new Date());
  // Within the same day the list is left alone, with what has been scrolled through.
  const moveOn = useCallback(async () => {
    const next = new Date();
    setNow((old) => (dayOf(next) === dayOf(old) ? old : next));
  }, []);
  useOnReturn(moveOn);
  return now;
}

export function GameFeed(props: GameFeedProps) {
  const now = useListTime();
  // A new day is a new list, so that no page of one list asks for other days than the rest.
  return <DayFeed key={dayOf(now)} now={now} {...props} />;
}

function DayFeed({ now, toRequest, empty }: GameFeedProps & { now: Date }) {
  const [request] = useState(() => toRequest(now));
  const feed = useFeed(request);
  if (!feed.items) {
    if (feed.error === undefined) return <FeedSkeleton />;
    return (
      <div className="pt-9">
        <LoadError error={feed.error} onRetry={feed.loadMore} />
      </div>
    );
  }
  if (feed.items.length === 0 && !feed.hasNext) return empty;
  return (
    <>
      <DayList games={feed.items} now={now} onJoined={feed.markJoined} onGone={feed.reread} />
      <MoreItems {...feed} moreLabel={t('games.more')} endText={t('games.end')} />
    </>
  );
}
