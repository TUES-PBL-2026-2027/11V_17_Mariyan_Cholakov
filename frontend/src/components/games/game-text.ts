import type { FeedItem, GameFormat } from '@/lib/api';
import { t } from '@/lib/messages';
import { dateText, dayOf, shortWeekday, timeText } from '@/lib/sofia-time';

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

export function formatName(format: GameFormat): string {
  return t(format === 'DOUBLES' ? 'game.doubles' : 'game.singles');
}

/** The parts a game's day and start time are written with. */
export function startParts(startsAt: string) {
  const day = dayOf(startsAt);
  return { weekday: shortWeekday(day), date: dateText(day), time: timeText(startsAt) };
}

export const gameTitle = (startsAt: string): string => t('game.title', startParts(startsAt));

export const gameSub = (format: GameFormat, club: string): string =>
  t('game.sub', { format: formatName(format), club });

export const levelText = (min: number, max: number): string =>
  t('game.level', { range: levelRange(min, max) });

export const hoursText = (startsAt: string, endsAt: string): string =>
  t('game.hours', { from: timeText(startsAt), to: timeText(endsAt) });

export function spotsText(freeSpots: number): string {
  return freeSpots === 1 ? t('game.spot') : t('game.spots', { count: freeSpots });
}
