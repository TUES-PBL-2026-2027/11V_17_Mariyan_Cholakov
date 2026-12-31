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
import { PodiumItem, RankingRow } from './RankingRow';
import { useRanking } from './useRanking';

// Just above the tab bar and its hairline. It only fades in, as rising would show it behind the bar.
const PINNED =
  'sticky animate-fade-in bottom-[calc(var(--tab-bar-height)+var(--tab-bar-gap)+1px)] border-t bg-card shadow-[0_-4px_16px_rgb(15_17_16/0.06)]';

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
        <RankingRow entry={me} isOwn isPinned />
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

function hasPodium(entries: RankingEntry[]): boolean {
  return (
    entries.length >= 3 &&
    entries[0]?.position === 1 &&
    entries[1]?.position === 2 &&
    entries[2]?.position === 3
  );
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
  const showPodium = hasPodium(list.items);
  const podium = showPodium ? list.items.slice(0, 3) : [];
  const rest = showPodium ? list.items.slice(3) : list.items;
  return (
    <>
      <ol
        data-cascade
        className={cx(
          'mx-4',
          showPodium
            ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)_minmax(0,1fr)] items-end gap-x-2'
            : 'border-t border-line',
        )}
      >
        {podium.map((entry) => (
          <PodiumItem key={entry.userId} entry={entry} isOwn={entry.userId === myId} />
        ))}
        {rest.map((entry, index) => (
          <RankingRow
            key={entry.userId}
            entry={entry}
            isOwn={entry.userId === myId}
            inGrid={showPodium}
            isFirstInCard={index === 0}
          />
        ))}
      </ol>
      <OwnLine me={list.me} entries={list.items} isMember={isMember} isPinned={isPinned} />
      <MoreItems {...list} moreLabel={t('ranking.more')} />
    </>
  );
}
