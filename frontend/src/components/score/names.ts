import { t } from '@/lib/messages';
import { otherSide, type Side } from './board';

/** How a side is written on the board and in sentences about it. */
export interface Team {
  name: string;
  /** Whether it is one person or two, which changes the verb. */
  isPair: boolean;
  isViewer: boolean;
}

export function team(names: readonly string[], isViewer = false): Team {
  const [first = '', second] = isViewer ? [t('score.you'), ...names.slice(1)] : names;
  const name = second === undefined ? first : t('score.pair', { first, second });
  return { name, isPair: second !== undefined, isViewer };
}

/** "You win 2–1", with the winner's sets first. */
export function winText(teams: readonly [Team, Team], sets: [number, number], winner: Side) {
  const { name, isPair, isViewer } = teams[winner];
  const single = isViewer ? t('score.youWin') : t('score.oneWins', { name });
  const who = isPair ? t('score.pairWins', { name }) : single;
  return { who, count: `${sets[winner]}–${sets[otherSide(winner)]}` };
}
