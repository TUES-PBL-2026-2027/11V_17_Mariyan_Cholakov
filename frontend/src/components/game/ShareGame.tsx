import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ShareResult } from '@/components/ShareResult';
import { formatName, levelRange, startParts } from '@/components/games/game-text';
import type { GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { returnTo } from '@/lib/back-target';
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
    share({
      text: shareText(game),
      url: `${window.location.origin}/g/${game.shareCode}`,
    });
  return { outcome, url, shareGame };
}

/** Sharing as the screen's main action, for the player who is looking for others. */
export function ShareGameButton({ game }: { game: GameDetails }) {
  const { outcome, url, shareGame } = useShareGame(game);
  const router = useRouter();
  const toGames = () => returnTo('/games', router);
  // Once the link is on its way, the game is waited for among the others.
  const shareAndLeave = () =>
    void shareGame().then((result) => {
      if (result === 'shared') toGames();
    });
  return (
    // `data-share` keeps focus from landing here when something else in the bar is replaced.
    <div data-share className="grid gap-2.5">
      <Button size="large" isPinned onClick={shareAndLeave}>
        {t('game.share')}
      </Button>
      <ShareResult outcome={outcome} url={url} />
      {/* A copied link has still to be sent, so the player leaves when ready. */}
      {(outcome === 'copied' || outcome === 'manual') && (
        <Button variant="text" onClick={toGames}>
          {t('game.toGames')}
        </Button>
      )}
    </div>
  );
}

/** The bar's main content, with a small share button beside it while there is a place to offer. */
export function WithShareLink({ game, children }: { game: GameDetails; children: ReactNode }) {
  const { outcome, url, shareGame } = useShareGame(game);
  if (game.freeSpots === 0) return children;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5">
      {children}
      <div data-share>
        <Button
          variant="secondary"
          size="icon"
          isPinned
          label={t('game.shareLink')}
          onClick={() => void shareGame()}
        >
          <Icon name="share" />
        </Button>
      </div>
      <ShareResult outcome={outcome} url={url} />
    </div>
  );
}
