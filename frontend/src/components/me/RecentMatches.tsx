import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import type { MatchDetails, RatingHistory } from '@/lib/api';
import { t } from '@/lib/messages';
import { MatchRow } from './MatchRow';

interface RecentMatchesProps {
  matches: MatchDetails[];
  playerId: number;
  /** Null until it is read, and when it can't be: the matches show without changes. */
  history: RatingHistory | null;
}

function NoMatches() {
  return (
    <EmptyState
      title={t('me.noMatchesTitle')}
      text={t('me.noMatchesText')}
      action={<Button href="/games">{t('match.findGame')}</Button>}
    />
  );
}

export function RecentMatches({ matches, playerId, history }: RecentMatchesProps) {
  if (matches.length === 0) return <NoMatches />;
  const entryOf = (match: MatchDetails) =>
    history?.entries.find((entry) => entry.matchId === match.id);
  const newestRated = matches.find(entryOf);
  return (
    <section className="px-4 pt-9">
      <h2 className="text-section">{t('me.recent')}</h2>
      <ul className="mt-1">
        {matches.map((match) => (
          <MatchRow
            key={match.id}
            match={match}
            playerId={playerId}
            entry={entryOf(match)}
            isNewestRated={match === newestRated}
          />
        ))}
      </ul>
    </section>
  );
}
