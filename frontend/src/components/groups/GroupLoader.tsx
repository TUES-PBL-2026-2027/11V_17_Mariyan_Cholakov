'use client';

import { useCallback, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { ApiError, getGroup, NOT_FOUND_STATUS, type GroupDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useLoad } from '@/lib/useLoad';

type Show = (group: GroupDetails) => ReactNode;

// The server answers the same for a group that is gone and one the player is not in.
export function GroupNotAvailable() {
  return (
    <NotAvailable
      header={t('group.tab')}
      backTo="/groups"
      title={t('group.missingTitle')}
      text={t('group.missingText')}
      action={<Button href="/groups">{t('group.toGroups')}</Button>}
    />
  );
}

function Pending({ children }: { children: ReactNode }) {
  return (
    <>
      <Header title={t('group.tab')} back={backTarget('/groups')} />
      <main>{children}</main>
    </>
  );
}

function Failed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return <GroupNotAvailable />;
  return (
    <Pending>
      <div className="pt-9">
        <LoadError error={error} onRetry={onRetry} />
      </div>
    </Pending>
  );
}

function LoadingGroup({ id, children }: { id: number; children: Show }) {
  const load = useCallback(() => getGroup(id), [id]);
  const { result, retry } = useLoad(load);
  if (!result) {
    return (
      <Pending>
        <FactsSkeleton label={t('group.loading')} />
      </Pending>
    );
  }
  if ('value' in result) return children(result.value);
  return <Failed error={result.error} onRetry={retry} />;
}

/** Shows a screen of one group. `id` is whatever the address says, so it is checked first. */
export function GroupLoader({ id, children }: { id: string; children: Show }) {
  const number = toId(id);
  if (number === null) return <GroupNotAvailable />;
  return <LoadingGroup id={number}>{children}</LoadingGroup>;
}
