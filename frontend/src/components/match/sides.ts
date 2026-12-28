import { startParts } from '@/components/games/game-text';
import { team, type Team } from '@/components/score/names';
import type { Oriented } from '@/components/score/orient';
import type { MatchDetails, SidePlayer } from '@/lib/api';
import { t } from '@/lib/messages';

/** The two sides as the viewer reads them, the upper row's first. */
export function teamsOf({ sides, isPlayer }: Oriented): [Team, Team] {
  const names = (side: number) => sides[side]!.map((player) => player.displayName);
  return [team(names(0), isPlayer), team(names(1))];
}

export function dateText(match: MatchDetails, club: string | null): string {
  const parts = startParts(match.playedAt);
  return club ? t('match.dateClub', { ...parts, club }) : t('match.date', { ...parts });
}

export function playerOf(match: MatchDetails, userId: number): SidePlayer | undefined {
  return [...match.side1, ...match.side2].find((player) => player.userId === userId);
}
