import { setsWon } from '@/components/score/board';
import { winText } from '@/components/score/names';
import { asSeenBy, orient } from '@/components/score/orient';
import { scoreText } from '@/components/score/score-text';
import type { DisputeDetails, DisputeResolution, MatchDetails, SetScore } from '@/lib/api';
import { t } from '@/lib/messages';
import { playerOf, teamsOf } from './sides';

export interface Settling {
  match: MatchDetails;
  dispute: DisputeDetails;
  adminId: number;
}

/** A score as the admin reads it, with who won it where the sets say so. */
export function reading({ match, adminId }: Settling, sets: readonly SetScore[]) {
  const seen = asSeenBy(match, adminId, sets);
  const won = setsWon(seen);
  const winner = won[0] === won[1] ? null : won[0] > won[1] ? 0 : 1;
  const teams = teamsOf(orient(match, adminId));
  const win = winner === null ? null : winText(teams, won, winner);
  return { score: scoreText(seen), win };
}

/** What each of the two cards is headed, and what the buttons that side with them say. */
export function sides({ match, dispute, adminId }: Settling) {
  const sender = playerOf(match, match.enteredBy);
  const name = playerOf(match, dispute.raisedBy)?.displayName ?? '';
  const isSender = match.enteredBy === adminId;
  const isRaiser = dispute.raisedBy === adminId;
  const other = sender ? { name: sender.displayName } : null;
  const sent = other
    ? t(isSender ? 'settle.youSent' : 'settle.sent', other)
    : t('settle.adminSent');
  const keep = other
    ? t(isSender ? 'settle.keepYours' : 'settle.keep', other)
    : t('settle.keepSent');
  return {
    sent,
    keep,
    says: t(isRaiser ? 'settle.youSay' : 'settle.says', { name }),
    use: t(isRaiser ? 'settle.useYours' : 'settle.use', { name }),
  };
}

/** What follows from each way of settling, said before it is done. */
export function consequence(settling: Settling, outcome: DisputeResolution): string {
  const { match, dispute } = settling;
  if (outcome === 'VOIDED') {
    const isDoubles = match.format === 'DOUBLES';
    return t(isDoubles ? 'settle.voidTextDoubles' : 'settle.voidText');
  }
  const sets = outcome === 'USED_PROPOSAL' ? dispute.proposedSets! : match.sets;
  const { score, win } = reading(settling, sets);
  const counts = t('settle.counts', { score, winner: win?.who ?? '' });
  const ratings = match.format === 'DOUBLES' ? [] : [t('settle.ratingsChange')];
  return [counts, ...ratings, t('settle.final')].join(' ');
}
