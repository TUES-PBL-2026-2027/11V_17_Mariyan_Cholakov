import Link from 'next/link';
import { Icon } from '@/components/Icon';
import type { Bracket, BracketMatch } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { placesOf, type Place, type Placed } from './draw';
import { matchTitle, placeName, sideCells, spokenScore, whenText } from './tournament-text';
import { YouTag } from './YouTag';

export interface CardContext {
  bracket: Bracket;
  tournamentId: number;
  viewerId: number;
  /** Whether the draw goes over more than one day. */
  withDay: boolean;
}

/** What has become of a match that is more than its time and court. */
export function stateText(match: BracketMatch): string | null {
  if (match.walkover) return t('tournaments.walkover');
  if (match.matchStatus === 'AWAITING_CONFIRMATION') return t('tournaments.waiting');
  if (match.matchStatus === 'DISPUTED') return t('tournaments.disputed');
  return match.live ? t('tournaments.live') : null;
}

/** The whole card as one sentence, for a screen reader. */
function cardName(placed: Placed, context: CardContext): string {
  const { match } = placed;
  const { bracket, viewerId, withDay } = context;
  const places = placesOf(match, bracket);
  const names = places.map((place) => {
    const name = placeName(place, bracket);
    const { player } = place;
    if (!player) return name;
    const you = player.userId === viewerId ? `, ${t('game.you')}` : '';
    return `${name}, ${t('tournaments.seed', { seed: player.seed })}${you}`;
  });
  const winner = [match.player1, match.player2].find((one) => one?.userId === match.winnerId);
  const score = spokenScore(match.sets);
  const when = t('tournaments.courtAt', {
    court: match.courtLabel,
    when: whenText(match.startsAt, withDay),
  });
  return [
    matchTitle(placed, bracket),
    t('tournaments.versus', { first: names[0]!, second: names[1]! }),
    score,
    winner &&
      t(match.walkover ? 'tournaments.goesThrough' : 'tournaments.wins', {
        name: winner.displayName,
      }),
    stateText(match),
    !winner && when,
  ]
    .filter(Boolean)
    .join('. ');
}

interface LineProps {
  place: Place;
  match: BracketMatch;
  side: 0 | 1;
  context: CardContext;
}

function PlayerLine({ place, match, side, context }: LineProps) {
  const { player } = place;
  const isWinner = player !== null && match.winnerId === player.userId;
  const isOut = match.winnerId !== null && !isWinner;
  return (
    <span
      className={cx(
        'grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2 px-2.5 py-1.5 text-secondary leading-tight',
        side === 1 && 'border-t border-line',
        isWinner && 'font-bold',
        (isOut || !player) && 'text-ink-2',
      )}
    >
      <span className="text-right text-label text-ink-2 tabular-nums">{player?.seed}</span>
      <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 wrap-anywhere">
        {placeName(place, context.bracket)}
        {player?.userId === context.viewerId && <YouTag />}
      </span>
      <span className="flex gap-1.5 tabular-nums">
        {sideCells(match.sets, side).map(({ value, tiebreak }, set) => (
          <span key={set}>
            {value}
            {tiebreak !== null && <sup className="text-[0.625rem]">{tiebreak}</sup>}
          </span>
        ))}
      </span>
    </span>
  );
}

function Footer({ match, withDay }: { match: BracketMatch; withDay: boolean }) {
  const state = stateText(match);
  if (match.winnerId !== null && !match.walkover) return null;
  return (
    <span className="flex flex-wrap items-center justify-between gap-x-2 border-t border-line px-2.5 py-1 text-label text-ink-2">
      {state && (
        <span className={cx('flex items-center gap-1.5', match.live && 'text-ink uppercase')}>
          {match.live && <span className="size-2 rounded-full bg-current" />}
          {state}
        </span>
      )}
      {match.winnerId === null && (
        <>
          <span className="flex min-w-0 items-center gap-1">
            <Icon name="court" size="small" />
            {match.courtLabel}
          </span>
          <span className="tabular-nums">{whenText(match.startsAt, withDay)}</span>
        </>
      )}
    </span>
  );
}

/** One match of the draw, which leads to its own screen. */
export function MatchCard({ placed, context }: { placed: Placed; context: CardContext }) {
  const { match } = placed;
  const places = placesOf(match, context.bracket);
  const isMine = places.some(({ player }) => player?.userId === context.viewerId);
  return (
    <Link
      href={`/tournaments/${context.tournamentId}/matches/${match.id}`}
      data-mine={isMine || undefined}
      data-live={match.live || undefined}
      className={cx(
        'block w-full scroll-mx-4 cursor-pointer rounded-large bg-card transition-colors hover:bg-fill/60 active:bg-fill',
        // One ring at a time: a match being played now is marked as that, also when it is yours.
        match.live
          ? 'ring-2 ring-ink ring-inset'
          : isMine
            ? 'ring-[1.5px] ring-btn ring-inset'
            : 'ring-1 ring-line ring-inset',
      )}
    >
      {/* One sentence to hear; the grid of numbers is for the eye. */}
      <span className="sr-only">{cardName(placed, context)}</span>
      <span aria-hidden="true" className="block">
        {places.map((place, side) => (
          <PlayerLine key={side} side={side as 0 | 1} {...{ place, match, context }} />
        ))}
        <Footer match={match} withDay={context.withDay} />
      </span>
    </Link>
  );
}
