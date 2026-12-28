import { MAX_SETS } from '@/lib/limits';
import { t } from '@/lib/messages';
import type { Side } from './board';
import { isTiebreakSet, offeredSets, type Draft } from './draft';

/** Something left out, and the place on the screen to go and fill it in. */
export interface Problem {
  message: string;
  place: string;
  select?: Draft['selected'];
}

export const cellPlace = (set: number, side: Side) => `cell-${set}-${side}`;
export const pointsPlace = (set: number) => `points-${set}`;
export const MATCH_POINTS_PLACE = 'match-points';
/** The id of the sentence that says what is wrong, for the field it is about. */
export const SCORE_ERROR_ID = 'score-error';
export const WINNER_PLACE = 'match-winner';
export const PARTNER_PLACE = 'partner';

const DECIDER = MAX_SETS - 1;

function deciderProblem({ matchWinner, matchPoints }: Draft): Problem | null {
  const select = { set: DECIDER, side: 0 as Side };
  if (matchWinner === null && matchPoints === '') return null;
  if (matchWinner === null) {
    return { message: t('score.needWinner'), place: WINNER_PLACE, select };
  }
  if (matchPoints !== '') return null;
  return { message: t('score.needLoserPoints'), place: MATCH_POINTS_PLACE, select };
}

function setProblem(draft: Draft, set: number): Problem | null {
  if (set === DECIDER && draft.isMatchTiebreak) return deciderProblem(draft);
  const entered = draft.sets[set]!;
  const [first, second] = entered.games;
  // Every set but the first may stay empty; what that means is for the backend to judge.
  if (first === null && second === null && set > 0) return null;
  const number = set + 1;
  if (first === null || second === null) {
    const side: Side = first === null ? 0 : 1;
    const message = t('score.needSet', { number });
    return { message, place: cellPlace(set, side), select: { set, side } };
  }
  if (!isTiebreakSet(entered) || entered.points !== '') return null;
  return { message: t('score.needPoints', { number }), place: pointsPlace(set) };
}

/** The first thing missing, before anything is sent. Whether the score is possible is not asked. */
export function missing(draft: Draft, isDoubles: boolean): Problem | null {
  if (isDoubles && draft.partnerId === null) {
    return { message: t('score.needPartner'), place: PARTNER_PLACE };
  }
  for (let set = 0; set < offeredSets(draft); set += 1) {
    const problem = setProblem(draft, set);
    if (problem) return problem;
  }
  return null;
}
