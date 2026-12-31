import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import type { Member } from '@/lib/api';
import { t } from '@/lib/messages';

interface MemberListProps {
  members: Member[];
  myId: number;
  /** An admin's rows open what can be done; anyone else's lead to the player's page. */
  onChoose?: (member: Member) => void;
}

type MemberRowProps = Omit<MemberListProps, 'members'> & { member: Member };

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

function MemberRow({ member, myId, onChoose }: MemberRowProps) {
  const isOwn = member.userId === myId;
  const href = onChoose || isOwn ? undefined : `/players/${member.userId}`;
  return (
    <ListRow
      leading={<Avatar name={member.displayName} size="medium" />}
      title={<Name member={member} isOwn={isOwn} />}
      href={href}
      onClick={onChoose && (() => onChoose(member))}
      trailing={(onChoose || href) && <Icon name="chevron" size="small" className="text-ink-2" />}
    />
  );
}

export function MemberList({ members, ...row }: MemberListProps) {
  return (
    <ul data-cascade>
      {members.map((member) => (
        <MemberRow key={member.userId} member={member} {...row} />
      ))}
    </ul>
  );
}
