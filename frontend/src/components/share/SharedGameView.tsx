import { CancelledNotice } from '@/components/game/CancelledNotice';
import { gameSub, gameTitle } from '@/components/games/game-text';
import { Header } from '@/components/Header';
import type { PublicGame } from '@/lib/api';
import type { ShareState } from '@/lib/share-state';
import { ShareBar } from './ShareBar';
import { ShareFacts } from './ShareFacts';

interface SharedGameViewProps {
  code: string;
  game: PublicGame;
  state: ShareState;
}

/** The game page as anyone with the link sees it. */
export function SharedGameView({ code, game, state }: SharedGameViewProps) {
  return (
    <>
      <Header
        title={gameTitle(game.startsAt)}
        sub={<span className="wrap-anywhere">{gameSub(game.format, game.clubName)}</span>}
      />
      <main className="pb-9">
        {state === 'cancelled' && <CancelledNotice />}
        <ShareFacts game={game} state={state} />
      </main>
      <ShareBar code={code} format={game.format} state={state} />
    </>
  );
}
