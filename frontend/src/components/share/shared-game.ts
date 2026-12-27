import 'server-only';
import { cache } from 'react';
import { getPublicGame, type PublicGame } from '@/lib/api';
import { API_ORIGIN } from '@/lib/origins';
import { shareState, type ShareState } from '@/lib/share-state';
import { readByCode } from './read-by-code';

export type SharedGame =
  | { status: 'found'; game: PublicGame; state: ShareState }
  | { status: 'missing' }
  | { status: 'failed'; error: unknown };

async function readGame(code: string): Promise<SharedGame> {
  const read = await readByCode('game', code, () => getPublicGame(code, API_ORIGIN));
  if (read.status !== 'found') return read;
  return { status: 'found', game: read.value, state: shareState(read.value, new Date()) };
}

/** The game behind a share link, read once for the page and its metadata. */
export const readSharedGame = cache(readGame);
