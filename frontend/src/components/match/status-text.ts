import { startParts } from '@/components/games/game-text';
import type { Oriented } from '@/components/score/orient';
import type { MatchDetails, SidePlayer } from '@/lib/api';
import { t } from '@/lib/messages';

function listed(players: SidePlayer[]): string {
  const names = players.map((player) => player.displayName);
  const second = names.pop() ?? '';
  return names.length === 0 ? second : t('match.and', { first: names.join(', '), second });
}

/** Where a score that waits for an answer stands, for the one who reads it. */
function awaitingText(match: MatchDetails, { sides }: Oriented, viewerId: number): string {
  const players = [...match.side1, ...match.side2];
  const sender = players.find((player) => player.userId === match.enteredBy);
  // The answer is the other side's, or everyone's where the sender did not play.
  const isAnswering = (side: SidePlayer[]) =>
    !side.some((player) => player.userId === match.enteredBy);
  const names = listed(sides.filter(isAnswering).flat());
  const when = t('match.when', startParts(match.confirmDeadline));
  if (match.enteredBy === viewerId) return t('match.sent', { names, when });
  if (!match.canAnswer) return t('match.waiting', { names, when });
  if (!sender) return t('match.toAnswerAdmin', { when });
  return t('match.toAnswer', { name: sender.displayName, when });
}

/** One true sentence about what the score counts for. */
export function statusText(match: MatchDetails, oriented: Oriented, viewerId: number): string {
  switch (match.status) {
    case 'AWAITING_CONFIRMATION':
      return awaitingText(match, oriented, viewerId);
    case 'CONFIRMED':
      return t(match.format === 'DOUBLES' ? 'match.confirmedDoubles' : 'match.confirmed');
    case 'DISPUTED':
      return t('match.disputed');
    case 'RESOLVED':
      return t('match.resolved');
    case 'VOIDED':
      return t('match.voided');
  }
}
