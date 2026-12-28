'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { GroupLoader, GroupNotAvailable } from '@/components/groups/GroupLoader';
import { InviteToGroup } from '@/components/groups/InviteToGroup';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { ApiError, listMembers, NOT_FOUND_STATUS, type GroupDetails, type Member } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';
import { PastResultForm } from './PastResultForm';

const playersPath = (groupId: number) => `/groups/${groupId}?tab=players`;

function AdminsOnly({ group }: { group: GroupDetails }) {
  return (
    <NotAvailable
      header={t('pastResult.title')}
      backTo={playersPath(group.id)}
      title={t('pastResult.adminsOnlyTitle')}
      text={t('pastResult.adminsOnlyText')}
      action={<Button href={playersPath(group.id)}>{t('pastResult.backToGroup')}</Button>}
    />
  );
}

function Screen({ group, children }: { group: GroupDetails; children: ReactNode }) {
  return (
    <>
      <Header
        title={t('pastResult.title')}
        sub={t('pastResult.sub')}
        back={backTarget(playersPath(group.id))}
      />
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}

function Alone({ group }: { group: GroupDetails }) {
  return (
    <>
      <EmptyState title={t('pastResult.aloneTitle')} text={t('pastResult.aloneText')} />
      <InviteToGroup group={group} />
    </>
  );
}

interface PlayersProps {
  group: GroupDetails;
  load: ReturnType<typeof useLoad<Member[]>>;
  onGone: () => void;
}

function Players({ group, load: { result, retry }, onGone }: PlayersProps) {
  if (!result) return <FactsSkeleton label={t('pastResult.loading')} />;
  if ('value' in result) {
    const members = result.value;
    if (members.length < 2) return <Alone group={group} />;
    return <PastResultForm groupId={group.id} initial={members} onGone={onGone} />;
  }
  return (
    <div className="pt-9">
      <LoadError error={result.error} onRetry={retry} />
    </div>
  );
}

const isNotFound = (error: unknown) =>
  error instanceof ApiError && error.status === NOT_FOUND_STATUS;

/** A group that goes while the screen is open takes the whole screen with it. */
function AdminScreen({ group }: { group: GroupDetails }) {
  const load = useLoad(useCallback(() => listMembers(group.id), [group.id]));
  const [isGone, setGone] = useState(false);
  const failed = load.result && 'error' in load.result ? load.result.error : undefined;
  if (isGone || isNotFound(failed)) return <GroupNotAvailable />;
  return (
    <Screen group={group}>
      <Players group={group} load={load} onGone={() => setGone(true)} />
    </Screen>
  );
}

function ForRole({ group }: { group: GroupDetails }) {
  return group.myRole === 'ADMIN' ? <AdminScreen group={group} /> : <AdminsOnly group={group} />;
}

/** `id` is the group's, as the address says it. */
export function PastResultScreen({ id }: { id: string }) {
  return <GroupLoader id={id}>{(group) => <ForRole group={group} />}</GroupLoader>;
}
