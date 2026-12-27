import { useState, type ReactNode } from 'react';
import { LoadError } from '@/components/LoadError';
import { MoreItems } from '@/components/MoreItems';
import type { FeedFilter } from '@/lib/api';
import { t } from '@/lib/messages';
import { DayList } from './DayList';
import { FeedSkeleton } from './FeedSkeleton';
import { useFeed } from './useFeed';

interface GameFeedProps {
  /** What to ask the feed for, as seen from the moment the list is first shown. */
  toRequest: (now: Date) => FeedFilter;
  /** Takes the list's place when there is no game to show. */
  empty: ReactNode;
}

export function GameFeed({ toRequest, empty }: GameFeedProps) {
  // Fixed for the life of the list, so that every page asks for the same days.
  const [now] = useState(() => new Date());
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
