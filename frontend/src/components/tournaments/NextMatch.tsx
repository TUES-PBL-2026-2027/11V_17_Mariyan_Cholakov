import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/messages';
import { findMatch, placesOf } from './draw';
import type { CardContext } from './MatchCard';
import { matchTitle, placeName, whenText } from './tournament-text';

export function NextMatch({ context }: { context: CardContext }) {
  const { bracket, tournamentId, viewerId, withDay } = context;
  const next = findMatch(bracket, bracket.myNextMatchId);
  if (!next) return null;
  const { match } = next;
  const opponent = placesOf(match, bracket).find(({ player }) => player?.userId !== viewerId)!;
  const seed = opponent.player && t('tournaments.seed', { seed: opponent.player.seed });
  return (
    <Link
      href={`/tournaments/${tournamentId}/matches/${match.id}`}
      className="mx-4 mt-4 block cursor-pointer rounded-group bg-card p-3.5 ring-1 ring-line ring-inset transition-colors hover:bg-fill/60 active:bg-fill"
    >
      <span className="block text-label text-green uppercase">
        {t('tournaments.next')} · {matchTitle(next, bracket)}
      </span>
      <b className="my-0.5 block text-row wrap-anywhere tabular-nums">
        {t('tournaments.against', { name: placeName(opponent, bracket) })}
        {seed && ` · ${seed}`}
      </b>
      <span className="flex flex-wrap gap-x-4 text-secondary text-ink-2">
        <span className="flex min-w-0 items-center gap-1.5">
          <Icon name="court" size="small" />
          {match.courtLabel}
        </span>
        <span className="flex items-center gap-1.5 tabular-nums">
          <Icon name="clock" size="small" />
          {whenText(match.startsAt, withDay)}
        </span>
      </span>
    </Link>
  );
}
