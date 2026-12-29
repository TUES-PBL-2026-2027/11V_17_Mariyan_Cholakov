'use client';

import { Button } from '@/components/Button';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useOnReturn } from '@/lib/useOnReturn';
import { GameView } from './GameView';
import { useGame } from './useGame';

function GameNotAvailable() {
  return (
    <NotAvailable
      header={t('game.tab')}
      title={t('game.missingTitle')}
      text={t('game.missingText')}
      action={<Button href="/games">{t('game.toGames')}</Button>}
    />
  );
}

function LoadingGame({ id }: { id: number }) {
  const { shown, ...actions } = useGame(id);
  // Others join and leave meanwhile, and the start may have passed.
  useOnReturn(actions.reload);
  if (shown && 'value' in shown) {
    return <GameView game={shown.value} seenAt={shown.seenAt} {...actions} />;
  }
  if (shown?.isMissing) return <GameNotAvailable />;
  return (
    <>
      <Header title={t('game.tab')} back={backTarget()} />
      <main>
        {shown ? (
          <div className="pt-9">
            <LoadError error={shown.error} onRetry={actions.retry} />
          </div>
        ) : (
          <FactsSkeleton label={t('game.loading')} />
        )}
      </main>
    </>
  );
}

/** `id` is whatever the address says, so it is checked before the server is asked. */
export function GameScreen({ id }: { id: string }) {
  const number = toId(id);
  return number === null ? <GameNotAvailable /> : <LoadingGame id={number} />;
}
