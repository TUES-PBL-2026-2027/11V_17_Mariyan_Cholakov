import type { MatchDetails, SetScore, SidePlayer } from '@/lib/api';
import type { Side } from './board';

export interface Oriented {
  /** The upper row's players first. */
  sides: [SidePlayer[], SidePlayer[]];
  sets: SetScore[];
  winner: Side;
  /** The viewer played, and stands first in the upper row. */
  isPlayer: boolean;
}

export const swapped = (set: SetScore): SetScore => ({
  games1: set.games2,
  games2: set.games1,
  tiebreak1: set.tiebreak2,
  tiebreak2: set.tiebreak1,
  matchTiebreak: set.matchTiebreak,
});

/**
 * Sets from the first side's view, as the server keeps them, turned to the viewer's own side, and
 * back again for sending: turning twice changes nothing.
 */
export function asSeenBy(
  match: MatchDetails,
  viewerId: number,
  sets: readonly SetScore[],
): SetScore[] {
  const isSecond = match.side2.some((player) => player.userId === viewerId);
  return isSecond ? sets.map(swapped) : [...sets];
}

/** A match as its viewer reads it: their own side on top. Others see the first side there. */
export function orient(match: MatchDetails, viewerId: number): Oriented {
  const isViewer = (player: SidePlayer) => player.userId === viewerId;
  const isSecond = match.side2.some(isViewer);
  const viewerFirst = (players: SidePlayer[]) =>
    [...players].sort((one, two) => Number(isViewer(two)) - Number(isViewer(one)));
  const upper = viewerFirst(isSecond ? match.side2 : match.side1);
  const lower = isSecond ? match.side1 : match.side2;
  const winner = match.winnerSide === 1 ? 0 : 1;
  return {
    sides: [upper, lower],
    sets: asSeenBy(match, viewerId, match.sets),
    winner: isSecond ? (winner === 0 ? 1 : 0) : winner,
    isPlayer: isSecond || match.side1.some(isViewer),
  };
}
