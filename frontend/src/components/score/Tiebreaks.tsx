import { MATCH_TIEBREAK_POINTS, MAX_SETS, TIEBREAK_POINTS } from '@/lib/limits';
import { t } from '@/lib/messages';
import { otherSide, type Side } from './board';
import { MATCH_POINTS_PLACE, pointsPlace } from './check';
import { changeSet, isTiebreakSet, offeredSets, winnerPoints } from './draft';
import type { Team } from './names';
import { PointsField } from './PointsField';
import type { ScoreEntry } from './useScoreDraft';

interface TiebreaksProps {
  form: ScoreEntry;
  teams: readonly [Team, Team];
}

/** "Stefan 7–5", once the loser's points are typed. */
function resultText(winner: Team, points: string, target: number) {
  if (points === '') return undefined;
  const loser = Number(points);
  const { name } = winner;
  return t('score.pointsResult', { name, winner: winnerPoints(loser, target), loser });
}

function SetTiebreak({ form, teams, set }: TiebreaksProps & { set: number }) {
  const entered = form.draft.sets[set]!;
  const [games1, games2] = entered.games;
  const winner: Side = games1! > games2! ? 0 : 1;
  const loser = teams[otherSide(winner)];
  const number = set + 1;
  return (
    <PointsField
      label={
        loser.isViewer
          ? t('score.yourPoints', { number })
          : t('score.theirPoints', { name: loser.name, number })
      }
      result={resultText(teams[winner], entered.points, TIEBREAK_POINTS)}
      value={entered.points}
      place={pointsPlace(set)}
      isInError={form.failure?.place === pointsPlace(set)}
      onChange={(points) => form.edit((old) => changeSet(old, set, { points }))}
    />
  );
}

function MatchPoints({ form, teams }: TiebreaksProps) {
  const { matchWinner, matchPoints } = form.draft;
  // Whose points are asked for is known once the winner is.
  if (matchWinner === null) return null;
  const loser = teams[otherSide(matchWinner)];
  return (
    <PointsField
      label={
        loser.isViewer
          ? t('score.yourMatchPoints')
          : t('score.theirMatchPoints', { name: loser.name })
      }
      result={resultText(teams[matchWinner], matchPoints, MATCH_TIEBREAK_POINTS)}
      value={matchPoints}
      place={MATCH_POINTS_PLACE}
      isInError={form.failure?.place === MATCH_POINTS_PLACE}
      onChange={(points) => form.edit((old) => ({ ...old, matchPoints: points }))}
    />
  );
}

/** The fields that a 7–6 set and the match tiebreak need. */
export function Tiebreaks(props: TiebreaksProps) {
  const { draft } = props.form;
  return Array.from({ length: offeredSets(draft) }, (_, set) => {
    if (set === MAX_SETS - 1 && draft.isMatchTiebreak) return <MatchPoints key={set} {...props} />;
    return isTiebreakSet(draft.sets[set]!) && <SetTiebreak key={set} set={set} {...props} />;
  });
}
