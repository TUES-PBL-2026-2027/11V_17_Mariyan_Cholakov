import { useAccount } from '@/components/account/AccountContext';
import { gameSub, gameTitle } from '@/components/games/game-text';
import { Header } from '@/components/Header';
import type { GameDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { barState } from './bar-state';
import { CancelledNotice } from './CancelledNotice';
import { GameBar } from './GameBar';
import { GameFacts } from './GameFacts';
import { PlayerList } from './PlayerList';

interface GameViewProps {
  game: GameDetails;
  seenAt: Date;
  show: (game: GameDetails) => void;
  reload: () => void;
}

function GameHeader({ game }: { game: GameDetails }) {
  return (
    <Header
      title={gameTitle(game.startsAt)}
      sub={<span className="wrap-anywhere">{gameSub(game.format, game.clubName)}</span>}
      back={backTarget()}
    />
  );
}

export function GameView({ game, seenAt, show, reload }: GameViewProps) {
  const { id } = useAccount();
  const state = barState(game, id, seenAt);
  const isPlaying = game.participants.some((player) => player.userId === id);
  const isOver = state === 'cancelled' || state === 'started';
  return (
    <>
      <GameHeader game={game} />
      <main className="pb-9">
        {state === 'cancelled' && <CancelledNotice />}
        <GameFacts game={game} canBook={state === 'author'} show={show} reload={reload} />
        <PlayerList game={game} hasOpenSpots={!isOver} />
      </main>
      <GameBar {...{ game, state, show, reload, isPlaying }} />
    </>
  );
}
