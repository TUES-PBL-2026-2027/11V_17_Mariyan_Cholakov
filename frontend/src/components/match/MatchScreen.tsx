'use client';

import { useCallback } from 'react';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import type { MatchDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { useOnReturn } from '@/lib/useOnReturn';
import { useShown } from '@/lib/useShown';
import { MatchFailed, MatchGone, Pending } from './MatchGone';
import { MatchView } from './MatchView';
import { readMatch } from './read-match';

function LoadingMatch({ id }: { id: number }) {
  const read = useCallback(() => readMatch(id), [id]);
  const { shown, show, reload, retry } = useShown(read);
  useOnReturn(reload);
  if (shown && 'value' in shown) {
    const loaded = shown.value;
    const showMatch = (match: MatchDetails) => {
      show({ ...loaded, match });
      // A score found disputed brings a group that has not been read yet.
      if (match.status === 'DISPUTED' && !loaded.group) void reload();
    };
    return <MatchView {...loaded} show={showMatch} />;
  }
  if (shown?.isMissing) return <MatchGone />;
  if (shown) return <MatchFailed error={shown.error} onRetry={retry} />;
  return (
    <Pending>
      <FactsSkeleton label={t('match.loading')} />
    </Pending>
  );
}

export function MatchScreen({ id }: { id: string }) {
  const number = toId(id);
  return number === null ? <MatchGone /> : <LoadingMatch id={number} />;
}
