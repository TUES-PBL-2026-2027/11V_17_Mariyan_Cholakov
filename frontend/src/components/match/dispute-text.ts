import { isSameScore } from '@/components/score/draft';
import { asSeenBy } from '@/components/score/orient';
import { scoreText } from '@/components/score/score-text';
import type { DisputeDetails, MatchDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { playerOf } from './sides';

export const REASON_LABELS = {
  WRONG_SCORE: 'dispute.wrongScore',
  DIDNT_PLAY: 'dispute.didntPlay',
  OTHER: 'dispute.other',
} as const;

const CLAIMS = {
  DIDNT_PLAY: ['disputed.youNotPlayed', 'disputed.notPlayed'],
  WRONG_SCORE: ['disputed.youWrong', 'disputed.wrong'],
  OTHER: ['disputed.youOther', 'disputed.otherSays'],
} as const;

interface Reading {
  match: MatchDetails;
  dispute: DisputeDetails;
  viewerId: number;
}

function written({ match, viewerId }: Reading, sets: MatchDetails['sets']): string {
  return scoreText(asSeenBy(match, viewerId, sets));
}

function claimText(reading: Reading): string {
  const { match, dispute, viewerId } = reading;
  const isViewer = dispute.raisedBy === viewerId;
  const name = playerOf(match, dispute.raisedBy)?.displayName ?? '';
  const { proposedSets } = dispute;
  if (proposedSets && !isSameScore(proposedSets, match.sets)) {
    const score = written(reading, proposedSets);
    return t(isViewer ? 'disputed.youSay' : 'disputed.says', { name, score });
  }
  return t(CLAIMS[dispute.reason][isViewer ? 0 : 1], { name });
}

function sentText(reading: Reading): string {
  const { match, viewerId } = reading;
  const score = written(reading, match.sets);
  if (match.enteredBy === viewerId) return t('disputed.youSent', { score });
  const sender = playerOf(match, match.enteredBy);
  return sender
    ? t('disputed.sent', { name: sender.displayName, score })
    : t('disputed.adminSent', { score });
}

/** What each side says, with every score written from the reader's side. */
export function disputeSummary(reading: Reading): string {
  const waiting = reading.match.format === 'DOUBLES' ? [] : [t('disputed.ratingsWait')];
  return [claimText(reading), sentText(reading), ...waiting].join(' ');
}
