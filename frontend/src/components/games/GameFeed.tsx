import { useState } from 'react';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { LoadError } from '@/components/LoadError';
import { filterQuery, toFeedFilter, type FeedFilters } from '@/lib/feed-filters';
import { t } from '@/lib/messages';
import { DayList } from './DayList';
import { FeedSkeleton } from './FeedSkeleton';
import { MoreGames } from './MoreGames';
import { useFeed } from './useFeed';

interface GameFeedProps {
  filters: FeedFilters;
  onClear: () => void;
}

function NoGames({ filters, onClear }: GameFeedProps) {
  if (filterQuery(filters)) {
    return (
      <EmptyState
        title={t('games.noMatchTitle')}
        text={t('games.noMatchText')}
        action={
          <Button variant="secondary" onClick={onClear}>
            {t('games.clear')}
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      title={t('games.emptyTitle')}
      text={t('games.emptyText')}
      action={<Button href="/games/new">{t('games.post')}</Button>}
    />
  );
}

export function GameFeed({ filters, onClear }: GameFeedProps) {
  // Fixed for the life of the list, so that every page asks for the same days.
  const [now] = useState(() => new Date());
  const [request] = useState(() => toFeedFilter(filters, now));
  const feed = useFeed(request);
  if (!feed.items) {
    if (feed.error === undefined) return <FeedSkeleton />;
    return (
      <div className="pt-9">
        <LoadError error={feed.error} onRetry={feed.loadMore} />
      </div>
    );
  }
  if (feed.items.length === 0 && !feed.hasNext) {
    return <NoGames filters={filters} onClear={onClear} />;
  }
  return (
    <>
      <DayList games={feed.items} now={now} onJoined={feed.markJoined} onGone={feed.reread} />
      <MoreGames {...feed} />
    </>
  );
}
