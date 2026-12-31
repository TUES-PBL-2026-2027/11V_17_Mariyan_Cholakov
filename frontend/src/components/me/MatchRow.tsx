import Link from 'next/link';
import { ratingChange, signed } from '@/components/match/rating';
import { team } from '@/components/score/names';
import { orient } from '@/components/score/orient';
import { scoreText } from '@/components/score/score-text';
import type { MatchDetails, RatingHistoryEntry } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

export interface MatchRowProps {
  match: MatchDetails;
  playerId: number;
  /** What the match did to the rating; missing for doubles, or when the history can't be read. */
  entry: RatingHistoryEntry | undefined;
  isNewestRated: boolean;
}

export function Result({ won }: { won: boolean }) {
  return (
    <span
      className={cx(
        'grid size-7 shrink-0 place-items-center rounded-[8px] text-[0.75rem] leading-none',
        won
          ? 'bg-ink font-bold text-ground'
          : 'bg-tray font-semibold text-ink-2 ring-1 ring-card-ring ring-inset',
      )}
    >
      <span aria-hidden="true">{t(won ? 'me.winLetter' : 'me.lossLetter')}</span>
      <span className="sr-only">{t(won ? 'me.won' : 'me.lost')}</span>
    </span>
  );
}

export function Change({ entry, isNewest }: { entry: RatingHistoryEntry; isNewest: boolean }) {
  const value = ratingChange(entry).change;
  const change = signed(value);
  return (
    <span
      className={cx(
        'ml-auto text-[0.84375rem] font-[650] tracking-[-0.01em] tabular-nums',
        isNewest ? (value > 0 ? 'text-green' : 'text-ink') : 'text-ink-2',
      )}
    >
      <span className="sr-only">{t('me.change', { change })}</span>
      <span aria-hidden="true">{change}</span>
    </span>
  );
}

export function MatchRow({ match, playerId, entry, isNewestRated }: MatchRowProps) {
  const { sides, sets, winner } = orient(match, playerId);
  const opponents = team(sides[1].map((player) => player.displayName)).name;
  return (
    <li className="border-b border-line/80 first:rounded-t-[20px] last:rounded-b-[20px] last:border-b-0">
      <Link
        href={`/matches/${match.id}`}
        className="flex min-h-11 items-center gap-3 px-4 py-3 transition-colors first:rounded-t-[20px] last:rounded-b-[20px] hover:bg-fill/45 active:bg-fill/75"
      >
        <Result won={winner === 0} />
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5">
          <span className="min-w-0 flex-[1_1_8rem]">
            <b className="block text-[0.90625rem] leading-[1.28] font-[620] text-ink wrap-anywhere">
              {opponents}
            </b>
            <span className="mt-0.5 block text-[0.78125rem] leading-[1.3] text-ink-2 tabular-nums">
              {scoreText(sets)}
            </span>
          </span>
          {match.format === 'DOUBLES' && (
            <span className="ml-auto text-[0.78125rem] font-medium text-ink-2">
              {t('me.doubles')}
            </span>
          )}
          {match.source === 'TOURNAMENT' && (
            <span className="ml-auto text-[0.78125rem] font-medium text-ink-2">
              {t('me.tournament')}
            </span>
          )}
          {entry && <Change entry={entry} isNewest={isNewestRated} />}
        </span>
      </Link>
    </li>
  );
}
