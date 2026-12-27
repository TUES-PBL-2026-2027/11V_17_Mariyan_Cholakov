import type { FeedItem } from '@/lib/api';
import { t } from '@/lib/messages';

export function levelRange(min: number, max: number): string {
  if (min === max) return min.toFixed(1);
  return t('games.levels', { min: min.toFixed(1), max: max.toFixed(1) });
}

/** The quiet line under a club's name. Singles is the usual game, so only doubles is named. */
export function gameMeta(game: FeedItem): string {
  return [
    levelRange(game.levelMin, game.levelMax),
    t('games.distance', { km: game.distanceKm.toFixed(1) }),
    game.format === 'DOUBLES' && t('games.doubles'),
    game.groupId !== null && t('games.group'),
  ]
    .filter(Boolean)
    .join(' · ');
}
