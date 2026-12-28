import { asSeenBy } from '@/components/score/orient';
import { scoreText } from '@/components/score/score-text';
import type { DisputeDetails, MatchDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { playerOf } from './sides';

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
  // Only a dispute with a proposed score waits for anyone.
  const score = written(reading, dispute.proposedSets!);
  if (dispute.raisedBy === viewerId) return t('disputed.youSay', { score });
  const name = playerOf(match, dispute.raisedBy)?.displayName ?? '';
  return t('disputed.says', { name, score });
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
