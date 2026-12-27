import 'server-only';
import { connection } from 'next/server';
import { ApiError, NOT_FOUND_STATUS } from '@/lib/api';

export type ReadByCode<T> =
  { status: 'found'; value: T } | { status: 'missing' } | { status: 'failed'; error: unknown };

// Anything else cannot be a code, and must not be able to change the address that is asked.
const POSSIBLE_CODE = /^[A-Za-z0-9]{1,12}$/;

function toFailure(what: string, error: unknown): ReadByCode<never> {
  if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return { status: 'missing' };
  console.error(`Could not read a shared ${what}`, error);
  return { status: 'failed', error };
}

/** What a link's code stands for, asked of the API on the server. */
export async function readByCode<T>(
  what: string,
  code: string,
  load: () => Promise<T>,
): Promise<ReadByCode<T>> {
  // What is behind a link changes, so it is read for every request and never while building.
  await connection();
  if (!POSSIBLE_CODE.test(code)) return { status: 'missing' };
  try {
    return { status: 'found', value: await load() };
  } catch (error) {
    return toFailure(what, error);
  }
}
