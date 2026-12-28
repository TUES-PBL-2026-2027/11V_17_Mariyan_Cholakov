'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { ApiError, NOT_FOUND_STATUS } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useLoad } from '@/lib/useLoad';
import { DisputeForm } from './DisputeForm';
import { MatchFailed, MatchGone, Pending } from './MatchGone';
import type { LoadedMatch } from './MatchView';
import { readGroup, readMatch, type GroupRead } from './read-match';
import { dateText } from './sides';

async function readDispute(id: number) {
  const loaded = await readMatch(id);
  return { ...loaded, group: await readGroup(loaded.match.groupId) };
}

const Loading = () => (
  <Pending>
    <FactsSkeleton label={t('match.loading')} />
  </Pending>
);

function Dispute({ match, club, group }: LoadedMatch & { group: GroupRead }) {
  const router = useRouter();
  const { id } = useAccount();
  const { canAnswer } = match;
  const path = `/matches/${match.id}`;
  useEffect(() => {
    if (!canAnswer) router.replace(path);
  }, [canAnswer, path, router]);
  if (!canAnswer) return <Loading />;
  return (
    <>
      <Header
        title={t('dispute.title')}
        sub={<span className="wrap-anywhere">{dateText(match, club)}</span>}
        back={backTarget(path)}
      />
      <main className="flex flex-1 flex-col">
        <DisputeForm match={match} group={group} viewerId={id} />
      </main>
    </>
  );
}

function LoadingDispute({ id }: { id: number }) {
  const load = useCallback(() => readDispute(id), [id]);
  const { result, retry } = useLoad(load);
  if (!result) return <Loading />;
  if ('value' in result) return <Dispute {...result.value} />;
  const { error } = result;
  if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return <MatchGone />;
  return <MatchFailed error={error} onRetry={retry} />;
}

/** `id` is the match's, as the address says it. */
export function DisputeScreen({ id }: { id: string }) {
  const number = toId(id);
  return number === null ? <MatchGone /> : <LoadingDispute id={number} />;
}
