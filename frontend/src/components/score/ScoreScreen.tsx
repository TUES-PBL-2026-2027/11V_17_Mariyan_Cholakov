'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { startParts } from '@/components/games/game-text';
import {
  ApiError,
  getGame,
  getGameResult,
  NOT_FOUND_STATUS,
  type GameDetails,
  type GameResultStatus,
} from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { RESULT_ENTRY_DAYS } from '@/lib/limits';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useLoad } from '@/lib/useLoad';
import { EntryForm } from './EntryForm';

function GameGone() {
  return (
    <NotAvailable
      header={t('score.title')}
      title={t('game.missingTitle')}
      text={t('game.missingText')}
      action={<Button href="/games">{t('game.toGames')}</Button>}
    />
  );
}

function Closed({ gameId }: { gameId: number }) {
  return (
    <NotAvailable
      header={t('score.title')}
      backTo={`/games/${gameId}`}
      title={t('score.closedTitle')}
      text={t('score.closedText', { days: RESULT_ENTRY_DAYS })}
      action={<Button href={`/games/${gameId}`}>{t('score.toGame')}</Button>}
    />
  );
}

function Page({ id, sub, children }: { id: number; sub?: ReactNode; children: ReactNode }) {
  return (
    <>
      <Header title={t('score.title')} sub={sub} back={backTarget(`/games/${id}`)} />
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}

function Entry({ game, status }: { game: GameDetails; status: GameResultStatus }) {
  const router = useRouter();
  const { matchId } = status;
  useEffect(() => {
    if (matchId !== null) router.replace(`/matches/${matchId}`);
  }, [matchId, router]);
  if (matchId === null && !status.canEnterResult) return <Closed gameId={game.id} />;
  const sub = t('score.sub', { ...startParts(game.startsAt), club: game.clubName });
  return (
    <Page id={game.id} sub={<span className="wrap-anywhere">{sub}</span>}>
      {matchId === null ? <EntryForm game={game} /> : <FactsSkeleton label={t('score.loading')} />}
    </Page>
  );
}

function Failed({ id, error, onRetry }: { id: number; error: unknown; onRetry: () => void }) {
  if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return <GameGone />;
  return (
    <Page id={id}>
      <div className="pt-9">
        <LoadError error={error} onRetry={onRetry} />
      </div>
    </Page>
  );
}

function LoadingScore({ id }: { id: number }) {
  const load = useCallback(() => Promise.all([getGame(id), getGameResult(id)]), [id]);
  const { result, retry } = useLoad(load);
  if (result && 'value' in result) {
    const [game, status] = result.value;
    return <Entry game={game} status={status} />;
  }
  if (result) return <Failed id={id} error={result.error} onRetry={retry} />;
  return (
    <Page id={id}>
      <FactsSkeleton label={t('score.loading')} />
    </Page>
  );
}

/** `id` is the game's, as the address says it. */
export function ScoreScreen({ id }: { id: string }) {
  const number = toId(id);
  return number === null ? <GameGone /> : <LoadingScore id={number} />;
}
