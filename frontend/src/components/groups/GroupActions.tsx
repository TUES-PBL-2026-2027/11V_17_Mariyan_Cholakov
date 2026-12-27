import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { t } from '@/lib/messages';
import { ACTIONS, type ActionName } from './group-actions';
import type { GroupState } from './useGroupState';

// The name stays after the sheet closes, so its text doesn't change while it goes.
function useQuestion() {
  const [question, setQuestion] = useState<{ name: ActionName; isOpen: boolean; askedAt: number }>({
    name: 'leave',
    isOpen: false,
    askedAt: 0,
  });
  const ask = (name: ActionName) =>
    setQuestion((old) => ({ name, isOpen: true, askedAt: old.askedAt + 1 }));
  const close = () => setQuestion((old) => ({ ...old, isOpen: false }));
  return { question, ask, close };
}

interface SheetProps {
  state: GroupState;
  question: ReturnType<typeof useQuestion>['question'];
  onClose: () => void;
  onLinkMade: () => void;
}

/** What an action needs of the screen it is taken on. */
function useActionContext({ state, onClose, onLinkMade }: Omit<SheetProps, 'question'>) {
  const router = useRouter();
  return {
    state,
    myId: useAccount().id,
    leave: () => router.replace('/groups'),
    linkMade: () => {
      onClose();
      onLinkMade();
    },
  };
}

function ActionSheet({ question, ...rest }: SheetProps) {
  const { state, onClose } = rest;
  const action = ACTIONS[question.name];
  const context = useActionContext(rest);
  return (
    <ConfirmSheet
      isOpen={question.isOpen}
      askId={question.askedAt}
      title={t(action.title)}
      confirmLabel={t(action.confirm)}
      keepLabel={t(action.keep)}
      isAllowed={!action.isForAdmins || state.group.myRole === 'ADMIN'}
      send={() => action.send(context)}
      refusalText={action.refusalText?.(context)}
      onClose={onClose}
    >
      <p>{t(action.text)}</p>
    </ConfirmSheet>
  );
}

function AdminButtons({ onAsk }: { onAsk: (name: ActionName) => void }) {
  return (
    <>
      <Button variant="secondary" size="large" onClick={() => onAsk('newLink')}>
        {t('groupActions.newLink')}
      </Button>
      <Button variant="danger" size="large" onClick={() => onAsk('delete')}>
        {t('groupActions.delete')}
      </Button>
    </>
  );
}

/** What changes the group itself, set apart from the list of its members. */
export function GroupActions({ state }: { state: GroupState }) {
  const { question, ask, close } = useQuestion();
  const [isLinkNew, setLinkNew] = useState(false);
  const isAdmin = state.group.myRole === 'ADMIN';
  const open = (name: ActionName) => {
    setLinkNew(false);
    ask(name);
  };
  return (
    <div className="mx-4 mt-9 grid gap-3 border-t border-line pt-6">
      <Button variant="secondary" size="large" onClick={() => open('leave')}>
        {t('groupActions.leave')}
      </Button>
      {isAdmin && <AdminButtons onAsk={open} />}
      <p role="status" className="text-center text-secondary font-semibold text-ink-2">
        {isLinkNew && t('groupActions.linkMade')}
      </p>
      <ActionSheet
        state={state}
        question={question}
        onClose={close}
        onLinkMade={() => setLinkNew(true)}
      />
    </div>
  );
}
