import { Avatar } from '@/components/Avatar';
import { PlayerLink } from '@/components/player/PlayerLink';
import type { RankingEntry } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

/** One line of a leaderboard. The player's own carries the peach plate. */
export function RankingRow({ entry, isOwn }: { entry: RankingEntry; isOwn: boolean }) {
  return (
    // At large text sizes the name gets the whole width, under what leads the row.
    <li
      className={cx(
        'group relative flex flex-wrap items-stretch gap-x-2.5 pl-4',
        isOwn && 'bg-card',
      )}
    >
      <div className="flex items-center gap-2.5 py-3.5">
        <span
          className={cx(
            'min-w-[34px] rounded-tag px-1 py-0.5 text-center font-[750] tabular-nums',
            isOwn && 'bg-accent text-on-accent',
          )}
        >
          {entry.position}
        </span>
        <Avatar name={entry.displayName} />
      </div>
      <div className="flex min-w-0 flex-[1_1_8rem] flex-wrap items-center gap-x-2.5 border-b border-line py-3.5 pr-4 group-last:border-b-0">
        <b className="min-w-0 flex-[1_1_5rem] font-[650] wrap-anywhere">
          <PlayerLink id={entry.userId} isOwn={isOwn}>
            {isOwn ? t('game.you') : entry.displayName}
          </PlayerLink>
        </b>
        <span className="ml-auto font-[750] tabular-nums">{Math.round(entry.rating)}</span>
      </div>
    </li>
  );
}
