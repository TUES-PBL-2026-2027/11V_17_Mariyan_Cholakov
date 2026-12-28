import { useEffect, useRef, useState, type RefObject } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Header } from '@/components/Header';
import { setsWon, toColumn } from '@/components/score/board';
import { winText } from '@/components/score/names';
import { orient, type Oriented } from '@/components/score/orient';
import { Scoreboard } from '@/components/score/Scoreboard';
import { WinLine } from '@/components/score/WinLine';
import type { MatchDetails, TournamentLink } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { AfterBar } from './AfterBar';
import type { Answering } from './answer';
import { AnswerActions } from './AnswerActions';
import { AnswerView } from './AnswerView';
import { ConfirmBar } from './ConfirmBar';
import { DisputedView, Quote } from './DisputedView';
import { RatingChange } from './RatingChange';
import { dateText, teamsOf } from './sides';
import { statusLines } from './status-text';

export interface LoadedMatch {
  match: MatchDetails;
  /** Null where there is no game, or it is not the viewer's to read. */
  club: string | null;
  /** Null unless it is a tournament match whose tournament the server names. */
  tournament: TournamentLink | null;
}

interface MatchViewProps extends LoadedMatch {
  show: (match: MatchDetails) => void;
}

/** A settled score counts just as a confirmed one does. */
const counts = ({ status }: MatchDetails) => status === 'CONFIRMED' || status === 'RESOLVED';

function titleOf(match: MatchDetails): string {
  if (match.canAnswer) return t('match.confirmTitle');
  if (match.canAnswerDispute) return t('answer.title');
  if (match.status === 'DISPUTED') return t('match.disputedTitle');
  if (match.status === 'VOIDED') return t('match.voidedTitle');
  return t(counts(match) ? 'match.confirmedTitle' : 'match.title');
}

/**
 * Moves focus to what changed when the button that had it is gone. Focus that is somewhere else,
 * after a quiet read, stays where it is.
 */
function useFocusOnChange(hasChanged: boolean, main: RefObject<HTMLElement | null>) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!hasChanged || document.activeElement !== document.body) return;
    const notice = main.current?.querySelector<HTMLElement>('[data-focus]');
    (notice ?? titleRef.current)?.focus();
  }, [hasChanged, main]);
  return titleRef;
}

/** Why what the viewer was about to answer is not there any more. */
function overtakenText({ status }: MatchDetails, wasDisputed: boolean): string {
  if (wasDisputed) return t('match.alreadySettled');
  return t(status === 'CONFIRMED' ? 'match.alreadyConfirmed' : 'match.overtaken');
}

// A score that is disputed or thrown out has no winner to name.
const HAS_WINNER: MatchDetails['status'][] = ['AWAITING_CONFIRMATION', 'CONFIRMED', 'RESOLVED'];

interface SummaryProps {
  match: MatchDetails;
  oriented: Oriented;
  /** The date, where the header has no room left for it. */
  date: string | null;
  notice: string | null;
}

function Summary({ match, oriented, date, notice }: SummaryProps) {
  const { id } = useAccount();
  const lines = statusLines(match, oriented, id);
  const hasWinner = HAS_WINNER.includes(match.status);
  // A note sent with the dispute is still there to be read once the match is thrown out.
  const comment = match.status === 'VOIDED' ? match.dispute?.comment : null;
  if (!hasWinner && !notice && !date && lines.length === 0) return null;
  return (
    <div className="mx-4 mt-3 grid gap-2 border-t border-line pt-4 wrap-anywhere">
      {hasWinner && (
        <WinLine {...winText(teamsOf(oriented), setsWon(oriented.sets), oriented.winner)} />
      )}
      {date && <p className="text-secondary text-ink-2">{date}</p>}
      {notice && (
        <p data-focus tabIndex={-1} className="font-semibold outline-hidden">
          {notice}
        </p>
      )}
      {lines.map((line) => (
        <p key={line} className="text-secondary text-ink-2">
          {line}
        </p>
      ))}
      {comment && (
        <div className="text-secondary text-ink-2">
          <Quote text={comment} />
        </div>
      )}
    </div>
  );
}

interface ScoreProps extends LoadedMatch {
  notice: string | null;
}

/** The board and everything said under it. */
function ScoreView({ match, club, notice }: ScoreProps) {
  const { id } = useAccount();
  const oriented = orient(match, id);
  const [first, second] = teamsOf(oriented);
  const isRated = oriented.isPlayer && counts(match) && match.format === 'SINGLES';
  const date = isRated ? dateText(match, club) : null;
  return (
    <>
      <Scoreboard names={[first.name, second.name]} columns={oriented.sets.map(toColumn)} />
      <Summary {...{ match, oriented, date, notice }} />
      {match.status === 'DISPUTED' && match.dispute && (
        <DisputedView match={match} dispute={match.dispute} viewerId={id} />
      )}
      {isRated && <RatingChange matchId={match.id} playerId={id} />}
    </>
  );
}

/** The dispute the viewer has to answer, or null for everyone else and every other state. */
function answeringOf(match: MatchDetails, viewerId: number): Answering | null {
  if (!match.canAnswerDispute || !match.dispute) return null;
  return { match, dispute: match.dispute, viewerId };
}

export function MatchView({ show, ...loaded }: MatchViewProps) {
  const { match, club, tournament } = loaded;
  const { id } = useAccount();
  const [firstStatus] = useState(match.status);
  const [isOvertaken, setOvertaken] = useState(false);
  const main = useRef<HTMLElement>(null);
  const hasChanged = match.status !== firstStatus;
  const titleRef = useFocusOnChange(hasChanged, main);
  const answering = answeringOf(match, id);
  const isPlayer = orient(match, id).isPlayer;
  const isRated = isPlayer && counts(match) && match.format === 'SINGLES';
  const line = isRated ? t('match.countsForYou') : dateText(match, club);
  const sub = match.source === 'TOURNAMENT' ? t('match.tournament', { line }) : line;
  const notice = isOvertaken ? overtakenText(match, firstStatus === 'DISPUTED') : null;
  // An answer that goes through leaves nothing to say about an earlier one that did not.
  const showAnswered = (next: MatchDetails) => {
    setOvertaken(false);
    show(next);
  };
  const answered = { show: showAnswered, onOvertaken: () => setOvertaken(true) };
  return (
    <>
      <Header
        title={titleOf(match)}
        titleRef={titleRef}
        sub={<span className="wrap-anywhere">{sub}</span>}
        back={backTarget()}
      />
      <main ref={main} className="pb-9">
        {answering ? (
          <AnswerView answering={answering} notice={notice} />
        ) : (
          <ScoreView {...loaded} notice={notice} />
        )}
      </main>
      {match.canAnswer && <ConfirmBar match={match} {...answered} />}
      {answering && <AnswerActions {...answering} {...answered} />}
      {isPlayer && counts(match) && (match.source !== 'TOURNAMENT' || tournament) && (
        <AfterBar hasChanged={hasChanged} tournament={tournament} />
      )}
    </>
  );
}
