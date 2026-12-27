import type { Metadata } from 'next';
import { levelRange } from '@/components/games/game-text';
import { CARD_SIZE, CARD_TYPE } from '@/components/share-card/card-format';
import type { PublicGame } from '@/lib/api';
import { t } from '@/lib/messages';
import type { ShareState } from '@/lib/share-state';
import { shareTitle, stateText } from './share-text';

function describe(game: PublicGame, state: ShareState): string {
  return t('share.description', {
    club: game.clubName,
    range: levelRange(game.levelMin, game.levelMax),
    state: stateText(state, game.freeSpots),
  });
}

/** The tags a chat app builds its preview from. */
export function shareMetadata(code: string, game: PublicGame, state: ShareState): Metadata {
  const title = shareTitle(game);
  const description = describe(game, state);
  const url = `/g/${code}`;
  const alt = t('share.imageAlt');
  const images = [{ url: `${url}/card.jpg`, ...CARD_SIZE, type: CARD_TYPE, alt }];
  return {
    title,
    description,
    openGraph: { title, description, url, type: 'website', siteName: t('app.name'), images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
