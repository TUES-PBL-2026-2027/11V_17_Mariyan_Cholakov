import { useEffect } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { LoadError } from '@/components/LoadError';
import { MoreItems } from '@/components/MoreItems';
import { ApiError, NOT_FOUND_STATUS, type RankingEntry, type RankingQuery } from '@/lib/api';
import { PROVISIONAL_MATCHES } from '@/lib/limits';
import { t } from '@/lib/messages';
import { RankingRow } from './RankingRow';
import { useRanking } from './useRanking';

interface RankingBoardProps {
  scope: RankingQuery['scope'];
  rankingKey?: number;
  /** Called when what the scope is narrowed to is not there any more. */
  onMissing: () => void;
}

function NobodyRanked() {
  const count = PROVISIONAL_MATCHES;
  return <EmptyState title={t('ranking.emptyTitle')} text={t('ranking.emptyText', { count })} />;
}

/** The player's own line when the list above has not reached it, or why there is none. */
function OwnLine({ me, entries }: { me: RankingEntry | null; entries: RankingEntry[] }) {
  if (!me) {
    return (
      <p className="p-4 text-center text-secondary text-ink-2">
        {t('ranking.unranked', { count: PROVISIONAL_MATCHES })}
      </p>
    );
  }
  if (entries.some((entry) => entry.userId === me.userId)) return null;
  return (
    <ul className="mt-4 border-y border-line">
      <RankingRow entry={me} isOwn />
    </ul>
  );
}

function useReportMissing(error: unknown, onMissing: () => void) {
  useEffect(() => {
    if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) onMissing();
  }, [error, onMissing]);
}

export function RankingBoard({ scope, rankingKey, onMissing }: RankingBoardProps) {
  const myId = useAccount().id;
  const list = useRanking(scope, rankingKey);
  useReportMissing(list.error, onMissing);
  if (!list.items) {
    if (list.error === undefined) return <FactsSkeleton label={t('ranking.loading')} />;
    return (
      <div className="pt-9">
        <LoadError error={list.error} onRetry={list.loadMore} />
      </div>
    );
  }
  if (list.items.length === 0 && !list.me && !list.hasNext) return <NobodyRanked />;
  return (
    <>
      <ol>
        {list.items.map((entry) => (
          <RankingRow key={entry.userId} entry={entry} isOwn={entry.userId === myId} />
        ))}
      </ol>
      <OwnLine me={list.me} entries={list.items} />
      <MoreItems {...list} moreLabel={t('ranking.more')} endText={t('ranking.end')} />
    </>
  );
}
