'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Avatar } from '@/components/Avatar';
import { Header } from '@/components/Header';
import { NotificationsBell } from '@/components/notifications/NotificationsBell';
import {
  filterQuery,
  NO_FILTERS,
  readFilters,
  toFeedFilter,
  type FeedFilters,
} from '@/lib/feed-filters';
import { initials } from '@/lib/initials';
import { t } from '@/lib/messages';
import { FilterBar } from './FilterBar';
import { GameFeed } from './GameFeed';
import { NoGames } from './NoGames';

function ProfileLink() {
  const { displayName } = useAccount();
  // The name starts with what is seen in the circle, so that saying it works.
  return (
    <Link
      href="/me"
      aria-label={t('games.profile', { initials: initials(displayName) })}
      className="grid size-11 place-items-center"
    >
      <Avatar name={displayName} tone="header" />
    </Link>
  );
}

/** The address is where the filters are kept, so that coming back to the screen finds them. */
function useFilters() {
  const router = useRouter();
  const filters = readFilters(useSearchParams());
  const setFilters = (next: FeedFilters) => {
    const query = filterQuery(next);
    router.replace(query ? `/games?${query}` : '/games', { scroll: false });
  };
  return { filters, setFilters };
}

export function GamesScreen() {
  const { filters, setFilters } = useFilters();
  const barRef = useRef<HTMLDivElement>(null);
  // The button that was pressed goes away with the empty list, so focus moves to the filters.
  const clear = () => {
    setFilters(NO_FILTERS);
    barRef.current?.querySelector('button')?.focus();
  };
  return (
    <>
      <Header
        title={t('games.title')}
        actions={
          <>
            <NotificationsBell />
            <ProfileLink />
          </>
        }
      />
      <main>
        <FilterBar ref={barRef} filters={filters} onChange={setFilters} />
        {/* A new key drops the old list, so a late answer for other filters is never shown. */}
        <GameFeed
          key={filterQuery(filters)}
          toRequest={(now) => toFeedFilter(filters, now)}
          empty={<NoGames filters={filters} onClear={clear} />}
        />
      </main>
    </>
  );
}
