'use client';

import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { GameSkeleton } from './GameSkeleton';
import { GameView } from './GameView';
import { NotAvailable } from './NotAvailable';
import { useGame } from './useGame';

const POSITIVE_WHOLE_NUMBER = /^[1-9]\d*$/;

function LoadingGame({ id }: { id: number }) {
  const { loaded, ...actions } = useGame(id);
  if (loaded && 'game' in loaded) return <GameView {...loaded} {...actions} />;
  if (loaded?.isMissing) return <NotAvailable />;
  return (
    <>
      <Header title={t('game.tab')} back={backTarget()} />
      <main>
        {loaded ? (
          <div className="pt-9">
            <LoadError error={loaded.error} onRetry={actions.retry} />
          </div>
        ) : (
          <GameSkeleton />
        )}
      </main>
    </>
  );
}

/** `id` is whatever the address says, so it is checked before the server is asked. */
export function GameScreen({ id }: { id: string }) {
  const number = Number(id);
  if (!POSITIVE_WHOLE_NUMBER.test(id) || !Number.isSafeInteger(number)) return <NotAvailable />;
  return <LoadingGame id={number} />;
}
