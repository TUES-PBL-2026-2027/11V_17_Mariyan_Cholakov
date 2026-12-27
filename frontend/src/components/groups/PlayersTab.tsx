import { useState } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Hint } from '@/components/Hint';
import { LoadError } from '@/components/LoadError';
import type { Member } from '@/lib/api';
import { t } from '@/lib/messages';
import { GroupActions } from './GroupActions';
import { MemberList } from './MemberList';
import { MemberSheet, type Chosen } from './MemberSheet';
import { useFocusRescue } from './useFocusRescue';
import type { GroupState } from './useGroupState';

function useChosen() {
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const choose = (member: Member) =>
    setChosen((old) => ({ member, isOpen: true, askedAt: (old?.askedAt ?? 0) + 1 }));
  const close = () => setChosen((old) => old && { ...old, isOpen: false });
  return { chosen, choose, close };
}

function Members({ state }: { state: GroupState }) {
  const { group, members, error, reload } = state;
  const myId = useAccount().id;
  const { chosen, choose, close } = useChosen();
  const listRef = useFocusRescue(chosen?.isOpen ?? false);
  const isAdmin = group.myRole === 'ADMIN';
  return (
    <>
      <div ref={listRef} tabIndex={-1} className="pt-2 outline-hidden">
        {error !== undefined && <LoadError error={error} onRetry={reload} />}
        {!members && error === undefined && <FactsSkeleton label={t('members.loading')} />}
        {members && (
          <MemberList members={members} myId={myId} onChoose={isAdmin ? choose : undefined} />
        )}
      </div>
      {members && isAdmin && (
        <div className="px-4 pt-3">
          <Hint>{t('members.hint')}</Hint>
        </div>
      )}
      {chosen && <MemberSheet chosen={chosen} state={state} myId={myId} onClose={close} />}
    </>
  );
}

export function PlayersTab({ state }: { state: GroupState }) {
  return (
    <>
      <Members state={state} />
      <GroupActions state={state} />
    </>
  );
}
