import { startParts } from '@/components/games/game-text';
import type { Oriented } from '@/components/score/orient';
import type { MatchDetails, SidePlayer } from '@/lib/api';
import { t } from '@/lib/messages';
import { playerOf } from './sides';

/** "Ana", "Ana and Boris", "Ana, Boris and Vera". */
export function listed(players: SidePlayer[]): string {
  const names = players.map((player) => player.displayName);
  const second = names.pop() ?? '';
  return names.length === 0 ? second : t('match.and', { first: names.join(', '), second });
}

/** When a score that nobody answers starts to count. */
export function deadlineText(match: MatchDetails): string {
  return t('match.when', startParts(match.confirmDeadline));
}

/** Who sent the score. A group admin who did not play is not named. */
export function senderText(match: MatchDetails): string {
  const { enteredBy } = match;
  const sender = playerOf(match, enteredBy);
  return sender ? t('match.sentBy', { name: sender.displayName }) : t('match.sentByAdmin');
}

/** The names of the players who are not on the side of the one given. */
export function opposing(sides: SidePlayer[][], userId: number): string {
  const isAnswering = (side: SidePlayer[]) => !side.some((player) => player.userId === userId);
  return listed(sides.filter(isAnswering).flat());
}

/** The names of those a waiting score is for. */
function askedNames(match: MatchDetails, { sides, winner }: Oriented): string {
  const { enteredBy } = match;
  if (playerOf(match, enteredBy)) return opposing(sides, enteredBy);
  // A result added by someone who did not play is for the side that lost.
  return listed(sides[winner === 0 ? 1 : 0]);
}

/** For a score that waits, read by someone who cannot answer it. */
function waitingText(match: MatchDetails, oriented: Oriented, viewerId: number): string {
  const names = askedNames(match, oriented);
  const key = match.enteredBy === viewerId ? 'match.sent' : 'match.waiting';
  return t(key, { names, when: deadlineText(match) });
}

/** A rated player reads what a confirmed score did from the rating itself. */
function confirmedLines({ format }: MatchDetails, { isPlayer }: Oriented): string[] {
  if (format === 'DOUBLES') return [t('match.confirmedDoubles')];
  return isPlayer ? [] : [t('match.confirmed')];
}

function resolvedText({ dispute }: MatchDetails): string {
  return t(dispute?.resolution === 'USED_PROPOSAL' ? 'match.corrected' : 'match.resolved');
}

/** Why a match does not count. A dispute from before the players settled them says no more. */
function voidedText(match: MatchDetails, viewerId: number): string {
  const { dispute } = match;
  if (dispute?.reason === 'WRONG_SCORE') return t('match.notAgreed');
  if (dispute?.reason !== 'DIDNT_PLAY') return t('match.voided');
  if (dispute.raisedBy === viewerId) return t('match.youNotPlayed');
  const name = playerOf(match, dispute.raisedBy)?.displayName ?? '';
  return t('match.notPlayed', { name });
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
      // The dispute has its own place under the board.
      return [];
    case 'RESOLVED': {
      const doubles = match.format === 'DOUBLES' ? [t('match.confirmedDoubles')] : [];
      return [resolvedText(match), ...doubles];
    }
    case 'VOIDED':
      return [voidedText(match, viewerId)];
  }
}
