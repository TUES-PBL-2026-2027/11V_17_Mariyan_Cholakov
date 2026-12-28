import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { LoadError } from '@/components/LoadError';
import { listMyGroups, type GroupSummary } from '@/lib/api';
import { t } from '@/lib/messages';
import { sortByName } from '@/lib/sort-by-name';
import { useLoad } from '@/lib/useLoad';
import { RankingBoard } from './RankingBoard';
import { ScopeFilter } from './ScopeFilter';

interface GroupRankingProps {
  /** Null, or an id that isn't one of the player's groups, comes to the first of them. */
  chosenId: number | null;
  onChoose: (groupId: number | null) => void;
}

function NoGroups() {
  const action = (
    <Button href="/groups" variant="secondary">
      {t('ranking.toGroups')}
    </Button>
  );
  const text = t('ranking.noGroupsText');
  return <EmptyState title={t('ranking.noGroupsTitle')} text={text} action={action} />;
}

type ChosenGroupProps = GroupRankingProps & {
  groups: GroupSummary[];
  /** Reads the groups again. */
  reload: () => void;
};

interface GroupFilterProps {
  groups: GroupSummary[];
  group: GroupSummary;
  onChoose: (groupId: number) => void;
}

function GroupFilter({ groups, group, onChoose }: GroupFilterProps) {
  return (
    <ScopeFilter<number>
      title={t('ranking.group')}
      chip={group.name}
      choices={groups.map(({ id, name }) => ({ value: id, label: name }))}
      value={group.id}
      onChange={onChoose}
    />
  );
}

function ChosenGroup({ groups, chosenId, onChoose, reload }: ChosenGroupProps) {
  const group = groups.find((one) => one.id === chosenId) ?? groups[0];
  if (!group) return <NoGroups />;
  // The group went away after the list was read, so both are out of date.
  const drop = () => {
    onChoose(null);
    reload();
  };
  return (
    <>
      <GroupFilter groups={groups} group={group} onChoose={onChoose} />
      <RankingBoard
        key={`group-${group.id}`}
        scope="group"
        rankingKey={group.id}
        isMember
        isPinned
        onMissing={drop}
      />
    </>
  );
}

export function GroupRanking(props: GroupRankingProps) {
  const { result, retry } = useLoad(listMyGroups);
  if (!result) return <FactsSkeleton label={t('groups.loading')} />;
  if ('error' in result) {
    return (
      <div className="pt-9">
        <LoadError error={result.error} onRetry={retry} />
      </div>
    );
  }
  return <ChosenGroup {...props} groups={sortByName(result.value)} reload={retry} />;
}
