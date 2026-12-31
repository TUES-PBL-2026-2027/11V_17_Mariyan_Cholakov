import Link from 'next/link';
import { Icon } from '@/components/Icon';
import type { GroupSummary, Member } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { initials } from '@/lib/initials';
import { t } from '@/lib/messages';
import { GroupMark } from './GroupMark';
import { playersText } from './group-text';
import type { GroupPulse } from './useGroupSummaries';

const MAX_AVATARS = 4;

function meta({ memberCount, role }: GroupSummary): string {
  const players = playersText(memberCount);
  return role === 'ADMIN' ? t('groups.admin', { players }) : players;
}

function MemberStack({ members, total }: { members: Member[]; total: number }) {
  const shown = members.slice(0, MAX_AVATARS);
  const extra = Math.max(0, total - shown.length);
  return (
    <div aria-hidden="true" className="flex items-center">
      {shown.map((member, index) => (
        <span
          key={member.userId}
          className={cx(
            'grid size-7 shrink-0 place-items-center rounded-full border border-card-ring bg-control text-[0.625rem] font-bold tracking-[-0.01em] text-ink ring-2 ring-tray',
            index > 0 && '-ml-1.5',
          )}
        >
          {initials(member.displayName)}
        </span>
      ))}
      {extra > 0 && (
        <span className="ml-1.5 text-[0.75rem] font-medium text-ink-2 tabular-nums">+{extra}</span>
      )}
    </div>
  );
}

function PulseTray({ pulse, memberCount }: { pulse: GroupPulse; memberCount: number }) {
  const hasMembers = pulse.members.length > 0;
  const hasRank = pulse.meRank !== null || pulse.leader !== null;
  if (!hasMembers && !hasRank) return null;
  const leaderFirst = pulse.leader?.displayName.split(' ')[0] ?? pulse.leader?.displayName;
  return (
    <div className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[13px] bg-tray px-3 py-2 ring-1 ring-card-ring/70 ring-inset">
      {hasMembers ? <MemberStack members={pulse.members} total={memberCount} /> : <span />}
      {pulse.meRank ? (
        <span className="text-[0.78125rem] font-semibold text-green tabular-nums">
          {t('groups.yourRank', { rank: pulse.meRank.position })}
        </span>
      ) : (
        leaderFirst && (
          <span className="text-[0.78125rem] font-medium text-ink-2">
            {t('groups.leader', { name: leaderFirst })}
          </span>
        )
      )}
    </div>
  );
}

export function GroupList({
  groups,
  pulseByGroup = {},
}: {
  groups: GroupSummary[];
  pulseByGroup?: Record<number, GroupPulse>;
}) {
  return (
    <ul data-cascade className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4 pt-3">
      {groups.map((group) => {
        const pulse = pulseByGroup[group.id];
        return (
          <li
            key={group.id}
            className="relative isolate rounded-[20px] bg-card shadow-card ring-1 ring-card-ring transition-[box-shadow,transform] ring-inset wrap-anywhere active:scale-[0.99] forced-colors:border"
          >
            <Link
              href={`/groups/${group.id}`}
              className="flex items-center gap-3 px-4 py-3.5 after:absolute after:inset-0"
            >
              <GroupMark name={group.name} />
              <div className="min-w-0 flex-1">
                <span className="block text-[0.96875rem] leading-[1.28] font-[620] tracking-[-0.014em] text-ink wrap-anywhere">
                  {group.name}
                </span>
                <span className="mt-0.5 block text-[0.8125rem] leading-[1.35] text-ink-2 tabular-nums">
                  {meta(group)}
                </span>
              </div>
              <Icon name="chevron" size="small" className="shrink-0 text-ink-2/60" />
            </Link>
            {pulse && <PulseTray pulse={pulse} memberCount={group.memberCount} />}
          </li>
        );
      })}
    </ul>
  );
}
