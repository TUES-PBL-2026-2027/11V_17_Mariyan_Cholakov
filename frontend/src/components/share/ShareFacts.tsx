import { Fact } from '@/components/game/Fact';
import { hoursText, levelText } from '@/components/games/game-text';
import type { PublicGame } from '@/lib/api';
import type { ShareState } from '@/lib/share-state';
import { stateText } from './share-text';

export function ShareFacts({ game, state }: { game: PublicGame; state: ShareState }) {
  // Once a game is off or under way, its free spots are of no use to anyone.
  const hasSpots = state === 'open' || state === 'full';
  return (
    <div className="px-4 pt-1.5">
      <ul>
        <Fact icon="rankings">{levelText(game.levelMin, game.levelMax)}</Fact>
        <Fact icon="clock">{hoursText(game.startsAt, game.endsAt)}</Fact>
        {hasSpots && <Fact icon="groups">{stateText(state, game.freeSpots)}</Fact>}
      </ul>
    </div>
  );
}
