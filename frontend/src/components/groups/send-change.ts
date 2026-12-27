import { ApiError, FORBIDDEN_STATUS, NOT_FOUND_STATUS } from '@/lib/api';

const isStatus = (error: unknown, status: number) =>
  error instanceof ApiError && error.status === status;

// Somebody else changed the group meanwhile, so what is shown is out of date.
const isStale = (error: unknown) =>
  isStatus(error, FORBIDDEN_STATUS) || isStatus(error, NOT_FOUND_STATUS);

/** For removing what may be gone already, which then counts as done. */
export function ignoreNotFound(error: unknown): void {
  if (!isStatus(error, NOT_FOUND_STATUS)) throw error;
}

/** Sends a change and reads the group again, also when the refusal shows it to be out of date. */
export async function sendChange<Answer>(
  send: () => Promise<Answer>,
  reload: () => Promise<void>,
): Promise<Answer> {
  try {
    return await send();
  } catch (error) {
    if (isStale(error)) await reload();
    throw error;
  }
}
