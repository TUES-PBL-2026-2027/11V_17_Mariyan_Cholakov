'use client';

import { useCallback, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { ApiError, getGame, getMatch, type MatchDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useOnReturn } from '@/lib/useOnReturn';
import { useShown } from '@/lib/useShown';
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
  const read = useCallback(() => readMatch(id), [id]);
  const { shown, show, reload, retry } = useShown(read);
  useOnReturn(reload);
  if (shown && 'value' in shown) {
    const { club } = shown.value;
    const showMatch = (match: MatchDetails) => show({ match, club });
    return <MatchView {...shown.value} show={showMatch} />;
  }
  if (shown?.isMissing) return <MatchGone />;
  return (
    <Pending>
      {shown ? (
        <div className="pt-9">
          <LoadError error={shown.error} onRetry={retry} />
        </div>
      ) : (
        <FactsSkeleton label={t('match.loading')} />
      )}
    </Pending>
  );
}

export function MatchScreen({ id }: { id: string }) {
  const number = toId(id);
  return number === null ? <MatchGone /> : <LoadingMatch id={number} />;
}
