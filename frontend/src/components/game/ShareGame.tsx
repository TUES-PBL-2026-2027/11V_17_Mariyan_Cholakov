import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ShareResult } from '@/components/ShareResult';
import { formatName, levelRange, startParts } from '@/components/games/game-text';
import type { GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { useShareLink } from '@/lib/useShareLink';

/** The words that go to the group chat above the link's preview. */
function shareText(game: GameDetails): string {
  const range = levelRange(game.levelMin, game.levelMax);
  return t('game.shareText', {
    format: formatName(game.format),
    ...startParts(game.startsAt),
    range,
  });
}

function useShareGame(game: GameDetails) {
  const { outcome, url, share } = useShareLink();
  const shareGame = () =>
    void share({
      text: shareText(game),
      url: `${window.location.origin}/g/${game.shareCode}`,
    });
  return { outcome, url, shareGame };
}

/** Sharing as the screen's main action, for the player who is looking for others. */
export function ShareGameButton({ game }: { game: GameDetails }) {
  const { outcome, url, shareGame } = useShareGame(game);
  return (
    // `data-share` keeps focus from landing here when something else in the bar is replaced.
    <div data-share className="grid gap-3">
      <Button size="large" isPinned onClick={shareGame}>
        {t('game.share')}
      </Button>
      <ShareResult outcome={outcome} url={url} />
    </div>
  );
}

/** The bar's main content, with a small share button beside it while there is a place to offer. */
export function WithShareLink({ game, children }: { game: GameDetails; children: ReactNode }) {
  const { outcome, url, shareGame } = useShareGame(game);
  if (game.freeSpots === 0) return children;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-3">
      {children}
      <div data-share>
        <Button
          variant="secondary"
          size="icon"
          isPinned
          label={t('game.shareLink')}
          onClick={shareGame}
        >
          <Icon name="share" />
        </Button>
      </div>
      <ShareResult outcome={outcome} url={url} />
    </div>
  );
}
