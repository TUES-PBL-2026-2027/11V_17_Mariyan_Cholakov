import { formatName, spotsText, startParts } from '@/components/games/game-text';
import type { PublicGame } from '@/lib/api';
import { t } from '@/lib/messages';
import type { ShareState } from '@/lib/share-state';

const CLOSED_TEXTS = {
  full: 'games.full',
  started: 'share.started',
  cancelled: 'share.cancelled',
} as const;

/** The free spots, or why there are none to offer. */
export function stateText(state: ShareState, freeSpots: number): string {
  return state === 'open' ? spotsText(freeSpots) : t(CLOSED_TEXTS[state]);
}

export function shareTitle({ format, startsAt }: PublicGame): string {
  return t('share.title', { format: formatName(format), ...startParts(startsAt) });
}
