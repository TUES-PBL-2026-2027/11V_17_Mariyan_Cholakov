import { useCallback } from 'react';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Hint } from '@/components/Hint';
import { LoadError } from '@/components/LoadError';
import { MoreItems } from '@/components/MoreItems';
import { listMyGames, type MyGame, type MyGamesQuery } from '@/lib/api';
import { LATE_NOTICE_HOURS } from '@/lib/late-notice';
import { t } from '@/lib/messages';
import { usePagedList } from '@/lib/usePagedList';
import { MyGameRow } from './MyGameRow';

type When = MyGamesQuery['when'];

const idOf = (game: MyGame) => game.id;

function NoGames({ when }: { when: When }) {
  if (when === 'past') {
    return <EmptyState title={t('myGames.noPlayedTitle')} text={t('myGames.noPlayedText')} />;
  }
  return (
    <EmptyState
      title={t('myGames.noUpcomingTitle')}
      text={t('myGames.noUpcomingText')}
      action={<Button href="/games">{t('match.findGame')}</Button>}
    />
  );
}

export function MyGamesList({ when }: { when: When }) {
  const fetchPage = useCallback((page: number) => listMyGames({ when, page }), [when]);
  const list = usePagedList(fetchPage, idOf);
  if (!list.items) {
    if (list.error === undefined) return <FactsSkeleton label={t('myGames.loading')} />;
    return (
      <div className="pt-9">
        <LoadError error={list.error} onRetry={list.loadMore} />
      </div>
    );
  }
  if (list.items.length === 0 && !list.hasNext) return <NoGames when={when} />;
  return (
    <>
      <ul>
        {list.items.map((game) => (
          <MyGameRow key={game.id} game={game} isUpcoming={when === 'upcoming'} />
        ))}
      </ul>
      <MoreItems {...list} moreLabel={t('myGames.more')} endText={t('myGames.end')} />
      {when === 'upcoming' && (
        <div className="px-4 pt-5">
          <Hint icon="shield">{t('myGames.leaveHint', { hours: LATE_NOTICE_HOURS })}</Hint>
        </div>
      )}
    </>
  );
}
