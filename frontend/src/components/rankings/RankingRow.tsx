import { PlayerLink } from '@/components/player/PlayerLink';
import type { RankingEntry } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { initials } from '@/lib/initials';
import { t } from '@/lib/messages';

const PODIUM_SLOT: Record<number, string> = {
  1: 'col-start-2 row-start-1 pt-4 pb-3.5',
  2: 'col-start-1 row-start-1 pt-3 pb-3',
  3: 'col-start-3 row-start-1 pt-3 pb-3',
};

function PodiumName({ name, isOwn }: { name: string; isOwn: boolean }) {
  if (isOwn) {
    return (
      <span className="block text-[0.8125rem] leading-[1.2] font-semibold text-ink">
        {t('game.you')}
      </span>
    );
  }
  const [first, ...rest] = name.split(' ');
  if (rest.length === 0) {
    return (
      <span className="block text-[0.8125rem] leading-[1.2] font-semibold text-ink wrap-anywhere">
        {first}
      </span>
    );
  }
  return (
    <>
      <span className="block text-[0.8125rem] leading-[1.2] font-semibold text-ink wrap-anywhere">
        {first}
      </span>{' '}
      <span className="mt-0.5 block text-[0.71875rem] leading-[1.2] font-normal text-ink-2 wrap-anywhere">
        {rest.join(' ')}
      </span>
    </>
  );
}

/** One of the top three places. The first stands in the middle, above the other two. */
export function PodiumItem({ entry, isOwn }: { entry: RankingEntry; isOwn: boolean }) {
  const isFirst = entry.position === 1;
  return (
    <li
      className={cx(
        'relative isolate mb-3 flex flex-col items-center rounded-[18px] px-2 text-center shadow-card ring-1 ring-card-ring transition-transform ring-inset wrap-anywhere active:scale-[0.98] forced-colors:border',
        'bg-card',
        PODIUM_SLOT[entry.position],
      )}
    >
      <span
        className={cx(
          'mb-2 text-[0.6875rem] leading-none font-bold tabular-nums',
          isFirst || isOwn ? 'text-green' : 'text-ink-2',
        )}
      >
        {entry.position}
      </span>
      <span
        aria-hidden="true"
        className={cx(
          'mb-2 grid shrink-0 place-items-center rounded-full font-bold tracking-[-0.01em]',
          isFirst
            ? 'size-11 bg-gradient-to-b from-btn-top to-btn text-[0.8125rem] text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_4px_12px_-2px_rgb(184_64_36/0.34)]'
            : isOwn
              ? 'size-9.5 bg-accent text-[0.75rem] text-on-accent ring-1 ring-green/20 ring-inset'
              : 'size-9.5 bg-tray text-[0.75rem] text-ink ring-1 ring-card-ring ring-inset',
        )}
      >
        {initials(entry.displayName)}
      </span>
      <div className="min-w-0">
        <PlayerLink id={entry.userId} isOwn={isOwn}>
          <PodiumName name={entry.displayName} isOwn={isOwn} />
        </PlayerLink>
      </div>
      <span
        className={cx(
          'mt-1.5 leading-none font-[760] tracking-[-0.025em] tabular-nums',
          isFirst ? 'text-[0.96875rem] text-green' : 'text-[0.875rem] text-ink',
        )}
      >
        {Math.round(entry.rating)}
      </span>
    </li>
  );
}

interface RankingRowProps {
  entry: RankingEntry;
  isOwn: boolean;
  isPinned?: boolean;
  inGrid?: boolean;
  isFirstInCard?: boolean;
}

/** One line of a standings card (or pinned own row). */
export function RankingRow({
  entry,
  isOwn,
  isPinned = false,
  inGrid = false,
  isFirstInCard = false,
}: RankingRowProps) {
  const isFirst = entry.position === 1;
  const isTopThree = entry.position <= 3;
  return (
    <li
      className={cx(
        'group relative flex flex-wrap items-center gap-x-2.5 px-2 transition-colors',
        inGrid && 'col-span-3',
        inGrid && isFirstInCard && 'border-t border-line',
        isOwn ? 'bg-card' : 'hover:bg-fill/45 active:bg-fill/75',
      )}
    >
      <div className="flex items-center gap-2.5 py-2.5">
        <span
          className={cx(
            'w-6 text-center text-[0.8125rem] tabular-nums',
            isFirst || isOwn
              ? 'font-bold text-green'
              : isTopThree
                ? 'font-bold text-ink'
                : 'font-semibold text-ink-2',
          )}
        >
          {entry.position}
        </span>
        <span
          aria-hidden="true"
          className={cx(
            'grid size-8 shrink-0 place-items-center rounded-full text-[0.6875rem] font-bold tracking-[-0.01em]',
            isFirst
              ? 'bg-gradient-to-b from-btn-top to-btn text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]'
              : isOwn
                ? 'bg-accent text-on-accent ring-1 ring-green/20 ring-inset'
                : 'bg-tray text-ink ring-1 ring-card-ring ring-inset',
          )}
        >
          {initials(entry.displayName)}
        </span>
      </div>
      <div
        className={cx(
          'flex min-w-0 flex-[1_1_8rem] flex-wrap items-center gap-x-2.5 py-2.5',
          !isOwn && !isPinned && 'border-b border-line',
        )}
      >
        <b
          className={cx(
            'min-w-0 flex-[1_1_5rem] text-[0.90625rem] leading-[1.25] wrap-anywhere',
            isOwn || isFirst ? 'font-[650] text-ink' : 'font-[560] text-ink',
          )}
        >
          <PlayerLink id={entry.userId} isOwn={isOwn}>
            {isOwn ? t('game.you') : entry.displayName}
          </PlayerLink>
        </b>
        <span
          className={cx(
            'ml-auto text-[0.90625rem] tracking-[-0.02em] tabular-nums',
            isFirst
              ? 'font-[760] text-green'
              : isOwn
                ? 'font-[720] text-ink'
                : 'font-[650] text-ink/85',
          )}
        >
          {Math.round(entry.rating)}
        </span>
      </div>
    </li>
  );
}
