import Link from 'next/link';
import { plateTone, ratingChange, signed } from '@/components/match/rating';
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
    <span className={cx('w-8 shrink-0 text-center', won ? 'font-extrabold' : 'text-ink-2')}>
      <span aria-hidden="true">{t(won ? 'me.winLetter' : 'me.lossLetter')}</span>
      <span className="sr-only">{t(won ? 'me.won' : 'me.lost')}</span>
    </span>
  );
}

export function Change({ entry, isNewest }: { entry: RatingHistoryEntry; isNewest: boolean }) {
  const change = signed(ratingChange(entry).change);
  return (
    <span
      className={cx(
        'ml-auto text-secondary font-[650] tabular-nums',
        isNewest
          ? cx('rounded-tag px-2 py-0.5', plateTone(ratingChange(entry).change))
          : 'text-ink-2',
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
    <li className="border-b border-line last:border-b-0">
      <Link href={`/matches/${match.id}`} className="flex min-h-11 items-center gap-3 py-3">
        <Result won={winner === 0} />
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5">
          <span className="min-w-0 flex-[1_1_8rem]">
            <b className="block font-[650] wrap-anywhere">{opponents}</b>
            <span className="block text-secondary text-ink-2 tabular-nums">{scoreText(sets)}</span>
          </span>
          {match.format === 'DOUBLES' && (
            <span className="ml-auto text-secondary text-ink-2">{t('me.doubles')}</span>
          )}
          {match.source === 'TOURNAMENT' && (
            <span className="ml-auto text-secondary text-ink-2">{t('me.tournament')}</span>
          )}
          {entry && <Change entry={entry} isNewest={isNewestRated} />}
        </span>
      </Link>
    </li>
  );
}
