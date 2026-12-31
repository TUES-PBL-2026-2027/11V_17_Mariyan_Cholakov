import { getGame, listMyGames, type GameDetails } from '@/lib/api';
import { useOnReturn } from '@/lib/useOnReturn';
import { useShown } from '@/lib/useShown';

// The list of one's own games says nothing of levels or notes, so each one shown is read itself.
async function loadHosted(): Promise<GameDetails[]> {
  const { items } = await listMyGames({ when: 'upcoming' });
  // A cancelled game is gone from the feed, so those the player only joined are told of here.
  const shown = items.filter((game) => game.hosting || game.status === 'CANCELLED');
  return Promise.all(shown.map((game) => getGame(game.id)));
}

/**
 * The games the player posted, and the cancelled ones they had a place in. None while they load,
 * or if that fails.
 */
export function useHostedGames(): GameDetails[] {
  const { shown, reload } = useShown(loadHosted);
  // A game can be cancelled while the app is in the background.
  useOnReturn(reload);
  return shown && 'value' in shown ? shown.value : [];
}
