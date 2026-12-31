import Link from 'next/link';
import { scoreText } from '@/components/score/score-text';
import { t } from '@/lib/messages';
import { placesOf, type Placed } from './draw';
import { stateText, type CardContext } from './MatchCard';
import { matchTitle, placeName, whenText } from './tournament-text';
import { YouTag } from './YouTag';

interface RowProps {
  placed: Placed;
  context: CardContext;
  /** Names the round under the players, where no heading above does. */
  withTitle?: boolean;
}

function outcome({ match }: Placed, names: string): string {
  if (match.walkover) return names;
  return match.sets.length > 0 ? scoreText(match.sets) : '';
}

/** Both names, with the viewer's own marked right after it. */
function Versus({ names, yours }: { names: [string, string]; yours: number }) {
  // Split at marks no name can hold, so that the words between stay the message's own.
  const [, between = ''] = t('tournaments.versus', { first: '\0', second: '\0' }).split('\0');
  const name = (side: number) => (
    <>
      {names[side]}
      {side === yours && (
        <>
          {' '}
          <YouTag />
        </>
      )}
    </>
  );
  return (
    <>
      {name(0)}
      {between}
      {name(1)}
    </>
  );
}

function Row({ placed, context, withTitle }: RowProps) {
  const { match } = placed;
  const { bracket, tournamentId, viewerId, withDay } = context;
  const places = placesOf(match, bracket);
  const [first, second] = places.map((place) => placeName(place, bracket));
  const yours = places.findIndex(({ player }) => player?.userId === viewerId);
  const winner = [match.player1, match.player2].find((one) => one?.userId === match.winnerId);
  const through = winner ? t('tournaments.goesThrough', { name: winner.displayName }) : '';
  const meta = [
    withTitle && matchTitle(placed, bracket),
    outcome(placed, through),
    // A walkover is said by the line above.
    !match.walkover && stateText(match),
  ].filter(Boolean);
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        href={`/tournaments/${tournamentId}/matches/${match.id}`}
        className="-mx-2 flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-control px-2 py-3 transition-colors hover:bg-fill/60 active:bg-fill"
      >
        <span className="min-w-14 text-row tabular-nums">
          {whenText(match.startsAt, withDay && !withTitle)}
        </span>
        <span className="min-w-0 flex-[1_1_9rem] wrap-anywhere">
          <span className="block font-[650]">
            <Versus names={[first!, second!]} yours={yours} />
          </span>
          {meta.length > 0 && (
            <span className="block text-secondary text-ink-2 tabular-nums">{meta.join(' · ')}</span>
          )}
        </span>
        <span className="ml-auto rounded-tag bg-tint px-2 py-0.5 text-[0.8125rem] font-bold text-green">
          {match.courtLabel}
        </span>
      </Link>
    </li>
  );
}

export function MatchRows({ matches, ...row }: Omit<RowProps, 'placed'> & { matches: Placed[] }) {
  return (
    <ul>
      {matches.map((placed) => (
        <Row key={placed.match.id} placed={placed} {...row} />
      ))}
    </ul>
  );
}
