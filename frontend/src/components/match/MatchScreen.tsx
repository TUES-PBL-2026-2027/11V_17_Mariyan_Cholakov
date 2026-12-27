'use client';

import { useCallback, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { ApiError, getGame, getMatch, NOT_FOUND_STATUS } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useLoad } from '@/lib/useLoad';
import { MatchView, type LoadedMatch } from './MatchView';

/** A refusal costs only the club's name; anything else is a fault and goes on. */
function withoutGame(error: unknown): null {
  if (error instanceof ApiError) return null;
  throw error;
}

async function readMatch(id: number): Promise<LoadedMatch> {
  const match = await getMatch(id);
  if (match.gamePostId === null) return { match, club: null };
  // The club is an extra: a group member who did not play may not read the game.
  const game = await getGame(match.gamePostId).catch(withoutGame);
  return { match, club: game?.clubName ?? null };
}

function MatchGone() {
  return (
    <NotAvailable
      header={t('match.tab')}
      title={t('match.missingTitle')}
      text={t('match.missingText')}
      action={<Button href="/games">{t('match.toGames')}</Button>}
    />
  );
}

function Pending({ children }: { children: ReactNode }) {
  return (
    <>
      <Header title={t('match.tab')} back={backTarget()} />
      <main>{children}</main>
    </>
  );
}

function LoadingMatch({ id }: { id: number }) {
  const load = useCallback(() => readMatch(id), [id]);
  const { result, retry } = useLoad(load);
  if (!result) {
    return (
      <Pending>
        <FactsSkeleton label={t('match.loading')} />
      </Pending>
    );
  }
  if ('value' in result) return <MatchView {...result.value} />;
  const { error } = result;
  if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return <MatchGone />;
  return (
    <Pending>
      <div className="pt-9">
        <LoadError error={error} onRetry={retry} />
      </div>
    </Pending>
  );
}

export function MatchScreen({ id }: { id: string }) {
  const number = toId(id);
  return number === null ? <MatchGone /> : <LoadingMatch id={number} />;
}
