'use client';

import { useState } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { NotAvailable } from '@/components/NotAvailable';
import { setsWon, toColumn } from '@/components/score/board';
import { team, winText } from '@/components/score/names';
import { Scoreboard } from '@/components/score/Scoreboard';
import { WinLine } from '@/components/score/WinLine';
import type { BracketMatch } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { dayOf, timeText } from '@/lib/sofia-time';
import { findMatch, placesOf, sidesFor, type Placed } from './draw';
import { MatchAdmin, type Refusal } from './MatchAdmin';
import { MatchResultForm } from './MatchResultForm';
import { dayText, matchTitle, placeName } from './tournament-text';
import { TournamentLoader, type Loaded } from './TournamentLoader';
import { useTitleFocus } from './useTitleFocus';
import { YouTag } from './YouTag';

/** Where the score stands, in a sentence. */
function stateLine(match: BracketMatch): string | null {
  if (match.walkover) return null;
  if (match.matchStatus === 'AWAITING_CONFIRMATION') return t('tournaments.matchWaiting');
  if (match.matchStatus === 'DISPUTED') return t('tournaments.matchDisputed');
  if (!match.player1 || !match.player2) return t('tournaments.playersUnknown');
  return match.winnerId === null && match.sets.length === 0 ? t('tournaments.notPlayed') : null;
}

interface SummaryProps {
  placed: Placed;
  loaded: Loaded;
}

/** The two places by name, while there is no score to put on a board. */
function Players({ placed, loaded }: SummaryProps) {
  const { id } = useAccount();
  return (
    <ul className="mx-4 mt-3 border-y border-line">
      {placesOf(placed.match, loaded.bracket).map((place, side) => (
        <li
          key={side}
          className="flex flex-wrap items-center gap-x-2 border-b border-line py-3 font-[650] wrap-anywhere last:border-b-0"
        >
          {placeName(place, loaded.bracket)}
          {place.player?.userId === id && <YouTag />}
        </li>
      ))}
    </ul>
  );
}

function Score({ placed, loaded }: SummaryProps) {
  const { id } = useAccount();
  const { match } = placed;
  const { players, sets } = sidesFor(match, id);
  if (sets.length === 0) return <Players placed={placed} loaded={loaded} />;
  const names = players.map((player) => player?.displayName ?? '');
  const isMine = players[0]?.userId === id;
  const teams = [team([names[0]!], isMine), team([names[1]!])] as const;
  const winner = match.winnerId === null ? null : match.winnerId === players[0]?.userId ? 0 : 1;
  return (
    <>
      <Scoreboard names={[teams[0].name, teams[1].name]} columns={sets.map(toColumn)} />
      {winner !== null && (
        <div className="px-4 pt-3">
          <WinLine {...winText(teams, setsWon(sets), winner)} />
        </div>
      )}
    </>
  );
}

function Status({ placed }: { placed: Placed }) {
  const { match } = placed;
  const winner = [match.player1, match.player2].find((one) => one?.userId === match.winnerId);
  const line = stateLine(match);
  return (
    <div className="grid justify-items-start gap-3 px-4 pt-4 wrap-anywhere">
      {match.walkover && winner && <p>{t('tournaments.noScore', { name: winner.displayName })}</p>}
      {line && <p className="text-secondary text-ink-2">{line}</p>}
      {/* The opponent confirms or disputes on the match itself. */}
      {match.canOpenScore && match.matchId !== null && (
        <Button variant="secondary" href={`/matches/${match.matchId}`}>
          {t('tournaments.openScore')}
        </Button>
      )}
    </div>
  );
}

function View({ placed, loaded }: SummaryProps) {
  const { id } = useAccount();
  const { match } = placed;
  const { tournament, bracket } = loaded;
  const [mine, opponent] = sidesFor(match, id).players;
  const [refused, setRefused] = useState<Refusal | null>(null);
  // Sending a score or an admin's action takes its own control away.
  const titleRef = useTitleFocus(
    [
      match.canEnterResult,
      match.canConfirm,
      match.canGiveWalkover,
      match.canMove,
      match.courtLabel,
      match.startsAt,
      match.matchId,
    ].join(),
  );
  const isEntering = match.canEnterResult && mine && opponent;
  const admin = <MatchAdmin {...loaded} {...{ match, refused }} onRefused={setRefused} />;
  const sub = [
    tournament.name,
    match.courtLabel,
    `${dayText(dayOf(match.startsAt))} ${timeText(match.startsAt)}`,
  ].join(' · ');
  return (
    <>
      <Header
        title={matchTitle(placed, bracket)}
        titleRef={titleRef}
        sub={<span className="wrap-anywhere tabular-nums">{sub}</span>}
        back={backTarget(`/tournaments/${tournament.id}`)}
      />
      <main className={cx('flex flex-1 flex-col', !isEntering && 'pb-9')}>
        {isEntering ? (
          <MatchResultForm
            tournamentId={tournament.id}
            matchId={match.id}
            opponent={opponent.displayName}
            reload={loaded.reload}
          >
            {admin}
          </MatchResultForm>
        ) : (
          <>
            <Score placed={placed} loaded={loaded} />
            <Status placed={placed} />
            {admin}
          </>
        )}
      </main>
    </>
  );
}

function Found({ matchId, ...loaded }: Loaded & { matchId: number | null }) {
  const placed = findMatch(loaded.bracket, matchId);
  if (!placed) {
    const href = `/tournaments/${loaded.tournament.id}`;
    return (
      <NotAvailable
        header={t('tournaments.tab')}
        backTo={href}
        title={t('tournaments.matchMissingTitle')}
        text={t('tournaments.matchMissingText')}
        action={<Button href={href}>{t('tournaments.toTournament')}</Button>}
      />
    );
  }
  return <View placed={placed} loaded={loaded} />;
}

export function TournamentMatchScreen({ id, matchId }: { id: string; matchId: string }) {
  return (
    <TournamentLoader id={id}>
      {(loaded) => <Found {...loaded} matchId={toId(matchId)} />}
    </TournamentLoader>
  );
}
