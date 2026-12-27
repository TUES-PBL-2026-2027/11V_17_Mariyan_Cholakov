import 'server-only';
import { connection } from 'next/server';
import { cache } from 'react';
import { ApiError, getPublicGame, NOT_FOUND_STATUS, type PublicGame } from '@/lib/api';
import { API_ORIGIN } from '@/lib/origins';
import { shareState, type ShareState } from '@/lib/share-state';

export type SharedGame =
  | { status: 'found'; game: PublicGame; state: ShareState }
  | { status: 'missing' }
  | { status: 'failed'; error: unknown };

// Anything else cannot be a code, and must not be able to change the address that is asked.
const POSSIBLE_CODE = /^[A-Za-z0-9]+$/;

function toFailure(error: unknown): SharedGame {
  if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return { status: 'missing' };
  console.error('Could not read a shared game', error);
  return { status: 'failed', error };
}

async function readGame(code: string): Promise<SharedGame> {
  // Spots change, so the game is read for every request and never while building.
  await connection();
  if (!POSSIBLE_CODE.test(code)) return { status: 'missing' };
  try {
    const game = await getPublicGame(code, API_ORIGIN);
    return { status: 'found', game, state: shareState(game, new Date()) };
  } catch (error) {
    return toFailure(error);
  }
}

/** The game behind a share link, read once for the page and its metadata. */
export const readSharedGame = cache(readGame);
