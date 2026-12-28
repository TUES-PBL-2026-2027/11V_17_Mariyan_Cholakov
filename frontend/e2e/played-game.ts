import { joinGame, type GameFormat } from '../src/lib/api';
import { postGame } from './feed';
import { startGameEarlier } from './test-db';
import { actAs, createUser, type Credentials } from './users';

interface PlayedOptions {
  format?: GameFormat;
  authorName?: string;
  /** Played in this group by these members of it, instead of by newly made players. */
  group?: { id: number; members: Credentials[] };
}

async function newPlayers(baseUrl: string, names: string[]) {
  const players: Credentials[] = [];
  for (const name of names) players.push(await createUser(baseUrl, { name }));
  return players;
}

/** A game that has started, with every place taken. The first player posted it. */
export async function playedGame(baseUrl: string, names: string[], options: PlayedOptions = {}) {
  const { format, authorName, group } = options;
  const [host, ...others] = group?.members ?? [];
  const posted = { format, authorName, author: host, groupId: group?.id };
  const { id, author } = await postGame(baseUrl, posted);
  const joining = group ? others : await newPlayers(baseUrl, names);
  for (const player of joining) {
    await actAs(baseUrl, player);
    await joinGame(id);
  }
  await startGameEarlier(id);
  return { id, players: [author, ...joining], path: `/games/${id}/score` };
}
