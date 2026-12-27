import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import type { Member } from '@/lib/api';
import { t } from '@/lib/messages';

interface MemberListProps {
  members: Member[];
  myId: number;
  /** Only an admin has anything to open. */
  onChoose?: (member: Member) => void;
}

function Name({ member, isOwn }: { member: Member; isOwn: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="min-w-0">{isOwn ? t('game.you') : member.displayName}</span>
      {member.role === 'ADMIN' && (
        <span className="rounded-tag bg-tint px-2 py-0.5 text-[0.8125rem] font-semibold text-green">
          {t('members.admin')}
        </span>
      )}
    </span>
  );
}

export function MemberList({ members, myId, onChoose }: MemberListProps) {
  return (
    <ul>
      {members.map((member) => (
        <ListRow
          key={member.userId}
          leading={<Avatar name={member.displayName} size="medium" />}
          title={<Name member={member} isOwn={member.userId === myId} />}
          onClick={onChoose && (() => onChoose(member))}
          trailing={onChoose && <Icon name="chevron" size="small" className="text-ink-2" />}
        />
      ))}
    </ul>
  );
}
