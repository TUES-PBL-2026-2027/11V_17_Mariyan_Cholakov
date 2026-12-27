import { useEffect, useRef, useState, type RefObject } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { startParts } from '@/components/games/game-text';
import { Header } from '@/components/Header';
import { setsWon, toColumn } from '@/components/score/board';
import { team, winText, type Team } from '@/components/score/names';
import { orient, type Oriented } from '@/components/score/orient';
import { Scoreboard } from '@/components/score/Scoreboard';
import { WinLine } from '@/components/score/WinLine';
import type { MatchDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { AfterBar } from './AfterBar';
import { ConfirmBar } from './ConfirmBar';
import { RatingChange } from './RatingChange';
import { statusLines } from './status-text';

export interface LoadedMatch {
  match: MatchDetails;
  /** Null where there is no game, or it is not the viewer's to read. */
  club: string | null;
}

interface MatchViewProps extends LoadedMatch {
  show: (match: MatchDetails) => void;
}

function teamsOf({ sides, isPlayer }: Oriented): [Team, Team] {
  const names = (side: number) => sides[side]!.map((player) => player.displayName);
  return [team(names(0), isPlayer), team(names(1))];
}

function dateText({ match, club }: LoadedMatch): string {
  const parts = startParts(match.playedAt);
  return club ? t('match.dateClub', { ...parts, club }) : t('match.date', { ...parts });
}

/** A settled score counts just as a confirmed one does. */
const counts = ({ status }: MatchDetails) => status === 'CONFIRMED' || status === 'RESOLVED';

function titleOf(match: MatchDetails): string {
  if (match.canAnswer) return t('match.confirmTitle');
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

interface SummaryProps {
  match: MatchDetails;
  oriented: Oriented;
  /** The date, where the header has no room left for it. */
  date: string | null;
  isOvertaken: boolean;
}

// A score that is disputed or thrown out has no winner to name.
const HAS_WINNER: MatchDetails['status'][] = ['AWAITING_CONFIRMATION', 'CONFIRMED', 'RESOLVED'];

function Summary({ match, oriented, date, isOvertaken }: SummaryProps) {
  const { id } = useAccount();
  const notice = match.status === 'CONFIRMED' ? 'match.alreadyConfirmed' : 'match.overtaken';
  return (
    <div className="mx-4 mt-3 grid gap-2 border-t border-line pt-4 wrap-anywhere">
      {HAS_WINNER.includes(match.status) && (
        <WinLine {...winText(teamsOf(oriented), setsWon(oriented.sets), oriented.winner)} />
      )}
      {date && <p className="text-secondary text-ink-2">{date}</p>}
      {isOvertaken && (
        <p data-focus tabIndex={-1} className="font-semibold outline-hidden">
          {t(notice)}
        </p>
      )}
      {statusLines(match, oriented, id).map((line) => (
        <p key={line} className="text-secondary text-ink-2">
          {line}
        </p>
      ))}
    </div>
  );
}

export function MatchView({ match, club, show }: MatchViewProps) {
  const { id } = useAccount();
  const oriented = orient(match, id);
  const teams = teamsOf(oriented);
  const [firstStatus] = useState(match.status);
  const [isOvertaken, setOvertaken] = useState(false);
  const main = useRef<HTMLElement>(null);
  const hasChanged = match.status !== firstStatus;
  const titleRef = useFocusOnChange(hasChanged, main);
  const isRated = oriented.isPlayer && counts(match) && match.format === 'SINGLES';
  const date = dateText({ match, club });
  return (
    <>
      <Header
        title={titleOf(match)}
        titleRef={titleRef}
        sub={<span className="wrap-anywhere">{isRated ? t('match.countsForYou') : date}</span>}
        back={backTarget()}
      />
      <main ref={main} className="pb-9">
        <Scoreboard names={[teams[0].name, teams[1].name]} columns={oriented.sets.map(toColumn)} />
        <Summary {...{ match, oriented, isOvertaken }} date={isRated ? date : null} />
        {isRated && <RatingChange matchId={match.id} playerId={id} />}
      </main>
      {match.canAnswer && (
        <ConfirmBar match={match} show={show} onOvertaken={() => setOvertaken(true)} />
      )}
      {oriented.isPlayer && counts(match) && <AfterBar hasChanged={hasChanged} />}
    </>
  );
}
