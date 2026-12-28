import { useEffect, useEffectEvent } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { LoadError } from '@/components/LoadError';
import { MoreItems } from '@/components/MoreItems';
import { ApiError, NOT_FOUND_STATUS, type RankingEntry, type RankingQuery } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { PROVISIONAL_MATCHES } from '@/lib/limits';
import { t } from '@/lib/messages';
import { RankingRow } from './RankingRow';
import { useRanking } from './useRanking';

// Just above the tab bar and its hairline.
const PINNED =
  'sticky bottom-[calc(var(--tab-bar-height)+1px+env(safe-area-inset-bottom))] border-t bg-ground';

interface RankingBoardProps {
  scope: RankingQuery['scope'];
  rankingKey?: number;
  /** Whether the player belongs to this leaderboard, so that not being on it can be explained. */
  isMember: boolean;
  /** Keeps the player's own line in sight while the list has not reached it. */
  isPinned?: boolean;
  /** Called when what the scope is narrowed to is not there any more. */
  onMissing: () => void;
}

function NobodyRanked() {
  const count = PROVISIONAL_MATCHES;
  return <EmptyState title={t('ranking.emptyTitle')} text={t('ranking.emptyText', { count })} />;
}

type OwnLineProps = Pick<RankingBoardProps, 'isMember' | 'isPinned'> & {
  me: RankingEntry | null;
  entries: RankingEntry[];
};

/** The player's own line when the list above has not reached it, or why there is none. */
function OwnLine({ me, entries, isMember, isPinned }: OwnLineProps) {
  if (!me) {
    if (!isMember) return null;
    return (
      <p className="p-4 text-center text-secondary text-ink-2">
        {t('ranking.unranked', { count: PROVISIONAL_MATCHES })}
      </p>
    );
  }
  if (entries.some((entry) => entry.userId === me.userId)) return null;
  return (
    <div className={cx('border-line', isPinned ? PINNED : 'mt-4 border-y')}>
      <p className="sr-only">{t('ranking.yourPlace')}</p>
      <ul>
        <RankingRow entry={me} isOwn />
      </ul>
    </div>
  );
}

function useReportMissing(error: unknown, onMissing: () => void) {
  // Reported once for each failure, however often the screen above makes a new function.
  const report = useEffectEvent(onMissing);
  useEffect(() => {
    if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) report();
  }, [error]);
}

export function RankingBoard(props: RankingBoardProps) {
  const { scope, rankingKey, isMember, isPinned, onMissing } = props;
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
      <OwnLine me={list.me} entries={list.items} isMember={isMember} isPinned={isPinned} />
      <MoreItems {...list} moreLabel={t('ranking.more')} endText={t('ranking.end')} />
    </>
  );
}
