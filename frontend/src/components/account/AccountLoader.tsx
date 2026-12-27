'use client';

import type { ReactNode } from 'react';
import { LoadError } from '@/components/LoadError';
import { useLoad } from '@/lib/useLoad';
import { PlayerProvider } from './AccountContext';
import { loadPlayer } from './load-player';

/** Asking for the player on arrival also finds an expired token at once. */
export function AccountLoader({ children }: { children: ReactNode }) {
  const { result, retry } = useLoad(loadPlayer);

  if (!result) return null;
  if ('error' in result) {
    return (
      <main className="flex flex-1 flex-col justify-center">
        <LoadError error={result.error} onRetry={retry} />
      </main>
    );
  }
  return <PlayerProvider player={result.value}>{children}</PlayerProvider>;
}
