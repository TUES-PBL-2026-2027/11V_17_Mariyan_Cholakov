import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Confirm } from '@/components/ConfirmSheet';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Sheet } from '@/components/Sheet';
import { changeRole, removeMember, type Member } from '@/lib/api';
import { statusErrorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useAsk } from '@/lib/useAsk';
import { ignoreNotFound, sendChange } from './send-change';
import type { GroupState } from './useGroupState';

export interface Chosen {
  member: Member;
  isOpen: boolean;
  /** Tells one opening of the sheet from the next. */
  askedAt: number;
}

interface MemberSheetProps {
  chosen: Chosen;
  state: GroupState;
  myId: number;
  onClose: () => void;
}

interface BodyProps extends MemberSheetProps {
  /** As the list has them now, or as they were when they were chosen. */
  member: Member;
  isAllowed: boolean;
}

const lastAdminText = (error: unknown) => statusErrorText(error, { 409: 'members.lastAdmin' });

function useRoleChange({ member, state, chosen, onClose }: BodyProps) {
  const { group, reload } = state;
  const role = member.role === 'ADMIN' ? 'MEMBER' : 'ADMIN';
  const send = async () => {
    await sendChange(() => changeRole(group.id, member.userId, role), reload);
    await reload();
    onClose();
  };
  return useAsk({ askId: chosen.askedAt, send, refusalText: lastAdminText });
}

function Actions(props: BodyProps & { onRemove: () => void }) {
  const { member, myId, isAllowed, onClose, onRemove } = props;
  const { ask, isPending, refusal } = useRoleChange(props);
  return (
    <div className="grid gap-3">
      {refusal && <ErrorMessage>{refusal}</ErrorMessage>}
      {member.userId !== myId && (
        <Button href={`/players/${member.userId}`} variant="secondary" size="large" isPinned>
          {t('members.profile')}
        </Button>
      )}
      {/* Not next to Close, where the button that confirms it appears: a double tap would remove. */}
      {isAllowed && member.userId !== myId && (
        <Button variant="danger" size="large" isPinned disabled={isPending} onClick={onRemove}>
          {t('members.remove')}
        </Button>
      )}
      {isAllowed && (
        <Button variant="secondary" size="large" isPinned isPending={isPending} onClick={ask}>
          {t(member.role === 'ADMIN' ? 'members.removeAdmin' : 'members.makeAdmin')}
        </Button>
      )}
      <Button size="large" isPinned disabled={isPending} onClick={onClose}>
        {t('sheet.close')}
      </Button>
    </div>
  );
}

function useRemoval({ member, state, onClose }: BodyProps) {
  const { group, reload } = state;
  return async () => {
    const remove = () => removeMember(group.id, member.userId).catch(ignoreNotFound);
    await sendChange(remove, reload);
    await reload();
    onClose();
  };
}

function Removal(props: BodyProps) {
  const { member, chosen, isAllowed, onClose } = props;
  const send = useRemoval(props);
  const textRef = useRef<HTMLParagraphElement>(null);
  // The button that was pressed is gone, so the question takes the focus and is read out.
  useEffect(() => textRef.current?.focus(), []);
  return (
    <Confirm
      askId={chosen.askedAt}
      send={send}
      confirmLabel={t('members.remove')}
      keepLabel={t('members.keep')}
      isAllowed={isAllowed}
      onClose={onClose}
    >
      <p ref={textRef} tabIndex={-1} className="wrap-anywhere outline-hidden">
        {t('members.removeText', { name: member.displayName })}
      </p>
    </Confirm>
  );
}

function Body(props: BodyProps) {
  const [isRemoving, setRemoving] = useState(false);
  if (isRemoving) return <Removal {...props} />;
  return <Actions {...props} onRemove={() => setRemoving(true)} />;
}

/** What an admin can do about one member. */
export function MemberSheet(props: MemberSheetProps) {
  const { chosen, state, onClose } = props;
  const listed = state.members?.find((one) => one.userId === chosen.member.userId);
  const member = listed ?? chosen.member;
  const isAllowed = state.group.myRole === 'ADMIN' && listed !== undefined;
  return (
    <Sheet isOpen={chosen.isOpen} onClose={onClose} title={member.displayName}>
      <Body key={chosen.askedAt} {...props} member={member} isAllowed={isAllowed} />
    </Sheet>
  );
}
