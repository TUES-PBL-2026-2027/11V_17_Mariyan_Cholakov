import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import type { GroupSummary } from '@/lib/api';
import { t } from '@/lib/messages';
import { GroupMark } from './GroupMark';
import { playersText } from './group-text';

function meta({ memberCount, role }: GroupSummary): string {
  const players = playersText(memberCount);
  return role === 'ADMIN' ? t('groups.admin', { players }) : players;
}

export function GroupList({ groups }: { groups: GroupSummary[] }) {
  return (
    <ul className="border-b border-line">
      {groups.map((group) => (
        <ListRow
          key={group.id}
          href={`/groups/${group.id}`}
          leading={<GroupMark name={group.name} />}
          title={group.name}
          meta={meta(group)}
          trailing={<Icon name="chevron" size="small" className="text-ink-2" />}
        />
      ))}
    </ul>
  );
}
