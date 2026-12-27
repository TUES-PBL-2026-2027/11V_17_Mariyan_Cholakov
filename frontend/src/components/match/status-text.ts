import { startParts } from '@/components/games/game-text';
import type { Oriented } from '@/components/score/orient';
import type { MatchDetails, SidePlayer } from '@/lib/api';
import { t } from '@/lib/messages';

function listed(players: SidePlayer[]): string {
  const names = players.map((player) => player.displayName);
  const second = names.pop() ?? '';
  return names.length === 0 ? second : t('match.and', { first: names.join(', '), second });
}

/** When a score that nobody answers starts to count. */
export function deadlineText(match: MatchDetails): string {
  return t('match.when', startParts(match.confirmDeadline));
}

/** Who sent the score. A group admin who did not play is not named. */
export function senderText({ side1, side2, enteredBy }: MatchDetails): string {
  const sender = [...side1, ...side2].find((player) => player.userId === enteredBy);
  return sender ? t('match.sentBy', { name: sender.displayName }) : t('match.sentByAdmin');
}

/** For a score that waits, read by someone who cannot answer it. */
function waitingText(match: MatchDetails, { sides }: Oriented, viewerId: number): string {
  // The answer is the other side's, or everyone's where the sender did not play.
  const isAnswering = (side: SidePlayer[]) =>
    !side.some((player) => player.userId === match.enteredBy);
  const names = listed(sides.filter(isAnswering).flat());
  const key = match.enteredBy === viewerId ? 'match.sent' : 'match.waiting';
  return t(key, { names, when: deadlineText(match) });
}

/** A rated player reads what a confirmed score did from the rating itself. */
function confirmedLines({ format }: MatchDetails, { isPlayer }: Oriented): string[] {
  if (format === 'DOUBLES') return [t('match.confirmedDoubles')];
  return isPlayer ? [] : [t('match.confirmed')];
}

/** The true sentences about where the score stands, under the board. */
export function statusLines(match: MatchDetails, oriented: Oriented, viewerId: number): string[] {
  switch (match.status) {
    case 'AWAITING_CONFIRMATION':
      // Whoever can answer reads it next to the button.
      return match.canAnswer ? [] : [waitingText(match, oriented, viewerId)];
    case 'CONFIRMED':
      return confirmedLines(match, oriented);
    case 'DISPUTED':
      return [t('match.disputed')];
    case 'RESOLVED': {
      const doubles = match.format === 'DOUBLES' ? [t('match.confirmedDoubles')] : [];
      return [t('match.resolved'), ...doubles];
    }
    case 'VOIDED':
      return [t('match.voided')];
  }
}
