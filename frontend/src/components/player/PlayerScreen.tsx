'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Button } from '@/components/Button';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { ApiError, getPlayer, getRatingHistory, NOT_FOUND_STATUS } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useLoad, valueOf } from '@/lib/useLoad';
import { PlayerView } from './PlayerView';

function PlayerNotAvailable() {
  return (
    <NotAvailable
      header={t('player.tab')}
      title={t('player.missingTitle')}
      text={t('player.missingText')}
      action={<Button href="/games">{t('game.toGames')}</Button>}
    />
  );
}

/** The player, and the reader's own history, which says what each shared match did to them. */
function usePlayerPage(id: number) {
  const viewerId = useAccount().id;
  const readPlayer = useCallback(() => getPlayer(id), [id]);
  const readHistory = useCallback(() => getRatingHistory(viewerId), [viewerId]);
  const player = useLoad(readPlayer);
  const history = useLoad(readHistory);
  return { player, history: valueOf(history.result) };
}

const isMissing = (error: unknown) =>
  error instanceof ApiError && error.status === NOT_FOUND_STATUS;

function LoadingPlayer({ id }: { id: number }) {
  const { player, history } = usePlayerPage(id);
  const { result, retry } = player;
  if (result && 'value' in result) return <PlayerView player={result.value} history={history} />;
  if (result && isMissing(result.error)) return <PlayerNotAvailable />;
  return (
    <>
      <Header title={t('player.tab')} back={backTarget()} />
      <main>
        {result ? (
          <div className="pt-9">
            <LoadError error={result.error} onRetry={retry} />
          </div>
        ) : (
          <FactsSkeleton label={t('player.loading')} />
        )}
      </main>
    </>
  );
}

function ToOwnPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/me');
  }, [router]);
  return null;
}

function OtherPlayer({ id }: { id: number }) {
  return useAccount().id === id ? <ToOwnPage /> : <LoadingPlayer id={id} />;
}

/** `id` is whatever the address says, so it is checked before the server is asked. */
export function PlayerScreen({ id }: { id: string }) {
  const number = toId(id);
  return number === null ? <PlayerNotAvailable /> : <OtherPlayer id={number} />;
}
