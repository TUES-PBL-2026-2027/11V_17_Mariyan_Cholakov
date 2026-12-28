'use client';

import { useCallback, type ReactNode, type Ref } from 'react';
import { Button } from '@/components/Button';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useOnReturn } from '@/lib/useOnReturn';
import { useShown } from '@/lib/useShown';
import { readTournament, type LoadedTournament } from './read-tournament';

export interface Loaded extends LoadedTournament {
  show: (next: LoadedTournament) => void;
  reload: () => Promise<void>;
}

export interface DeleteRefusal {
  deleteRefused: string | null;
  onDeleteRefused: (text: string | null) => void;
}

export interface TitleProps {
  /** For moving focus to the page's title. */
  titleRef: Ref<HTMLHeadingElement>;
}

type Show = (loaded: Loaded) => ReactNode;

export function TournamentGone() {
  return (
    <NotAvailable
      header={t('tournaments.tab')}
      backTo="/groups"
      title={t('tournaments.missingTitle')}
      text={t('tournaments.missingText')}
      action={<Button href="/groups">{t('tournaments.toGroups')}</Button>}
    />
  );
}

function Pending({ children }: { children: ReactNode }) {
  return (
    <>
      <Header title={t('tournaments.tab')} back={backTarget('/groups')} />
      <main>{children}</main>
    </>
  );
}

function Loading({ id, children }: { id: number; children: Show }) {
  const read = useCallback(() => readTournament(id), [id]);
  const { shown, show, reload, retry } = useShown(read);
  useOnReturn(reload);
  if (shown && 'value' in shown) return children({ ...shown.value, show, reload });
  if (shown?.isMissing) return <TournamentGone />;
  return (
    <Pending>
      {shown ? (
        <div className="pt-9">
          <LoadError error={shown.error} onRetry={retry} />
        </div>
      ) : (
        <FactsSkeleton label={t('tournaments.loading')} />
      )}
    </Pending>
  );
}

/** A tournament with its draw. `id` is whatever the address says, so it is checked first. */
export function TournamentLoader({ id, children }: { id: string; children: Show }) {
  const number = toId(id);
  if (number === null) return <TournamentGone />;
  return <Loading id={number}>{children}</Loading>;
}
