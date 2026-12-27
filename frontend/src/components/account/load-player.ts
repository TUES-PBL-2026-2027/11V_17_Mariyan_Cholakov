import { ApiError, getMe, getProfile, type Profile } from '@/lib/api';
import type { Player } from './AccountContext';

const NOT_FOUND_STATUS = 404;

// Not found is how the API says that onboarding is still ahead.
function findProfile(): Promise<Profile | null> {
  return getProfile().catch((error: unknown) => {
    if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return null;
    throw error;
  });
}

export async function loadPlayer(): Promise<Player> {
  const [account, profile] = await Promise.all([getMe(), findProfile()]);
  return { account, profile };
}
