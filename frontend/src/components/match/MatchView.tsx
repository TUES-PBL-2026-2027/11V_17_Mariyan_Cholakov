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
import { statusText } from './status-text';

export interface LoadedMatch {
  match: MatchDetails;
  /** Null where there is no game, or it is not the viewer's to read. */
  club: string | null;
}

function teamsOf({ sides, isPlayer }: Oriented): [Team, Team] {
  const names = (side: number) => sides[side]!.map((player) => player.displayName);
  return [team(names(0), isPlayer), team(names(1))];
}

function MatchHeader({ match, club }: LoadedMatch) {
  const parts = startParts(match.playedAt);
  const sub = club ? t('match.dateClub', { ...parts, club }) : t('match.date', { ...parts });
  return (
    <Header
      title={t('match.title')}
      sub={<span className="wrap-anywhere">{sub}</span>}
      back={backTarget()}
    />
  );
}

// A score that is disputed or thrown out has no winner to name.
const HAS_WINNER: MatchDetails['status'][] = ['AWAITING_CONFIRMATION', 'CONFIRMED', 'RESOLVED'];

export function MatchView({ match, club }: LoadedMatch) {
  const { id } = useAccount();
  const oriented = orient(match, id);
  const teams = teamsOf(oriented);
  return (
    <>
      <MatchHeader match={match} club={club} />
      <main className="pb-9">
        <Scoreboard names={[teams[0].name, teams[1].name]} columns={oriented.sets.map(toColumn)} />
        <div className="mx-4 mt-3 grid gap-2 border-t border-line pt-4 wrap-anywhere">
          {HAS_WINNER.includes(match.status) && (
            <WinLine {...winText(teams, setsWon(oriented.sets), oriented.winner)} />
          )}
          <p className="text-secondary text-ink-2">{statusText(match, oriented, id)}</p>
        </div>
      </main>
    </>
  );
}
