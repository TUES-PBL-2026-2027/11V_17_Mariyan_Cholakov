import { setsWon } from '@/components/score/board';
import { winText } from '@/components/score/names';
import { asSeenBy, orient } from '@/components/score/orient';
import { scoreText } from '@/components/score/score-text';
import type { DisputeDetails, MatchDetails, SetScore } from '@/lib/api';
import { t } from '@/lib/messages';
import { playerOf, teamsOf } from './sides';

/** A dispute and the player it waits for. */
export interface Answering {
  match: MatchDetails;
  dispute: DisputeDetails;
  viewerId: number;
}

export type Answer = 'accept' | 'reject';

/** A score as the viewer reads it, with who won it where the sets say so. */
export function reading({ match, viewerId }: Answering, sets: readonly SetScore[]) {
  const seen = asSeenBy(match, viewerId, sets);
  const won = setsWon(seen);
  const winner = won[0] === won[1] ? null : won[0] > won[1] ? 0 : 1;
  const teams = teamsOf(orient(match, viewerId));
  const win = winner === null ? null : winText(teams, won, winner);
  return { score: scoreText(seen), win };
}

export const raiserName = ({ match, dispute }: Answering): string =>
  playerOf(match, dispute.raisedBy)?.displayName ?? '';

/** What each of the two cards is headed. */
export function headings(answering: Answering) {
  const { match, viewerId } = answering;
  const sender = playerOf(match, match.enteredBy);
  const isSender = match.enteredBy === viewerId;
  const sent = sender
    ? t(isSender ? 'answer.youSent' : 'answer.sent', { name: sender.displayName })
    : t('answer.adminSent');
  return { sent, says: t('answer.says', { name: raiserName(answering) }) };
}

/** What follows from an answer, said before it is given. */
export function consequence(answering: Answering, answer: Answer): string {
  const { match, dispute } = answering;
  const isDoubles = match.format === 'DOUBLES';
  if (answer === 'reject') {
    const text = t(isDoubles ? 'answer.rejectTextPair' : 'answer.rejectText');
    return `${text} ${t('answer.final')}`;
  }
  const { score, win } = reading(answering, dispute.proposedSets!);
  const counts = t('answer.counts', { score, winner: win?.who ?? '' });
  const ratings = isDoubles ? [] : [t('answer.ratingsChange')];
  return [counts, ...ratings, t('answer.final')].join(' ');
}
