import Link from 'next/link';
import { Change, Result } from '@/components/me/MatchRow';
import { chartDate } from '@/components/rating/chart-text';
import { scoreText } from '@/components/score/score-text';
import type { HeadToHeadMatch, RatingHistory, RatingHistoryEntry } from '@/lib/api';

interface RowProps {
  match: HeadToHeadMatch;
  /** What the match did to the reader's rating, when their history can be read. */
  entry: RatingHistoryEntry | undefined;
  isNewestRated: boolean;
}

function Row({ match, entry, isNewestRated }: RowProps) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        href={`/matches/${match.matchId}`}
        className="-mx-2 flex min-h-11 items-center gap-3 rounded-small px-2 py-3 transition-colors hover:bg-fill/60 active:bg-fill"
      >
        <Result won={match.won} />
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5">
          <span className="min-w-0 flex-[1_1_8rem]">
            <b className="block font-[650] tabular-nums">{chartDate(match.playedAt, new Date())}</b>
            <span className="block text-secondary text-ink-2 tabular-nums">
              {scoreText(match.sets)}
            </span>
          </span>
          {entry && <Change entry={entry} isNewest={isNewestRated} />}
        </span>
      </Link>
    </li>
  );
}

interface HeadToHeadMatchesProps {
  matches: HeadToHeadMatch[];
  history: RatingHistory | null;
}

export function HeadToHeadMatches({ matches, history }: HeadToHeadMatchesProps) {
  // Against anyone, not only this player: an older match keeps its change quiet. Oldest first.
  const newestId = history?.entries.at(-1)?.matchId;
  return (
    <ul className="mt-1">
      {matches.map((match) => (
        <Row
          key={match.matchId}
          match={match}
          entry={history?.entries.find((entry) => entry.matchId === match.matchId)}
          isNewestRated={match.matchId === newestId}
        />
      ))}
    </ul>
  );
}
