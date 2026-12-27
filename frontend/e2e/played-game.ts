import { joinGame, type GameFormat } from '../src/lib/api';
import { postGame } from './feed';
import { startGameEarlier } from './test-db';
import { actAs, createUser, type Credentials } from './users';

/** A game that has started, with every place taken. The first player posted it. */
export async function playedGame(
  baseUrl: string,
  names: string[],
  format: GameFormat = 'SINGLES',
  authorName?: string,
) {
  const { id, author } = await postGame(baseUrl, { format, authorName });
  const players: Credentials[] = [author];
  for (const name of names) {
    const player = await createUser(baseUrl, { name });
    await actAs(baseUrl, player);
    await joinGame(id);
    players.push(player);
  }
  await startGameEarlier(id);
  return { id, players, path: `/games/${id}/score` };
}
