import { Fact } from '@/components/Fact';
import { hoursText } from '@/components/games/game-text';
import { LevelWords } from '@/components/games/LevelWords';
import type { PublicGame } from '@/lib/api';
import type { ShareState } from '@/lib/share-state';
import { stateText } from './share-text';

export function ShareFacts({ game, state }: { game: PublicGame; state: ShareState }) {
  // Once a game is off or under way, its free spots are of no use to anyone.
  const hasSpots = state === 'open' || state === 'full';
  return (
    <div className="px-4 pt-1.5">
      <ul>
        <Fact icon="rankings">
          <LevelWords min={game.levelMin} max={game.levelMax} />
        </Fact>
        <Fact icon="clock">
          <span className="tabular-nums">{hoursText(game.startsAt, game.endsAt)}</span>
        </Fact>
        {hasSpots && (
          <Fact icon="groups">
            <span className="tabular-nums">{stateText(state, game.freeSpots)}</span>
          </Fact>
        )}
      </ul>
    </div>
  );
}
