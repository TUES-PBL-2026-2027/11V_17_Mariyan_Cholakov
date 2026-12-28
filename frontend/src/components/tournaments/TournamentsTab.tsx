import { useCallback } from 'react';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { LoadError } from '@/components/LoadError';
import { listTournaments, type GroupDetails, type TournamentSummary } from '@/lib/api';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';
import { metaText, statusText } from './tournament-text';

function Meta({ tournament }: { tournament: TournamentSummary }) {
  const status = statusText(tournament.status);
  return (
    <>
      <span className="block">{metaText(tournament)}</span>
      <span className="block">
        {tournament.entered ? t('tournaments.state', { status }) : status}
      </span>
      {tournament.winner && (
        <span className="block font-semibold text-ink">
          {t('tournaments.won', { name: tournament.winner.displayName })}
        </span>
      )}
    </>
  );
}

function List({ tournaments }: { tournaments: TournamentSummary[] }) {
  return (
    <ul>
      {tournaments.map((tournament) => (
        <ListRow
          key={tournament.id}
          href={`/tournaments/${tournament.id}`}
          title={tournament.name}
          meta={<Meta tournament={tournament} />}
          trailing={<Icon name="chevron" size="small" className="text-ink-2" />}
        />
      ))}
    </ul>
  );
}

export function TournamentsTab({ group }: { group: GroupDetails }) {
  const { id } = group;
  const load = useCallback(() => listTournaments(id), [id]);
  const { result, retry } = useLoad(load);
  const isAdmin = group.myRole === 'ADMIN';
  if (!result) return <FactsSkeleton label={t('tournaments.loadingList')} />;
  if ('error' in result) {
    return (
      <div className="pt-5">
        <LoadError error={result.error} onRetry={retry} />
      </div>
    );
  }
  const create = isAdmin && (
    <Button variant="secondary" href={`/groups/${id}/tournaments/new`}>
      <Icon name="plus" size="small" />
      {t('tournaments.new')}
    </Button>
  );
  if (result.value.length === 0) {
    const text = t(isAdmin ? 'tournaments.emptyTextAdmin' : 'tournaments.emptyText');
    return <EmptyState title={t('tournaments.emptyTitle')} text={text} action={create} />;
  }
  return (
    <div className="pt-2">
      {create && <div className="flex justify-end px-4 pt-2 pb-1">{create}</div>}
      <List tournaments={result.value} />
    </div>
  );
}
