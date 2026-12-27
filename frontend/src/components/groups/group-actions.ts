import { deleteGroup, removeMember, replaceInviteCode } from '@/lib/api';
import { statusErrorText } from '@/lib/error-text';
import type { Outcome } from '@/lib/useAsk';
import { sendChange } from './send-change';
import type { GroupState } from './useGroupState';

export type ActionName = 'leave' | 'newLink' | 'delete';

interface Context {
  state: GroupState;
  myId: number;
  /** Leaves for the list, in this screen's place in the history. */
  leave: () => void;
  /** Closes the sheet and says that the link is new. */
  linkMade: () => void;
}

interface Action {
  title: 'groupActions.leaveTitle' | 'groupActions.newLinkTitle' | 'groupActions.deleteTitle';
  text: 'groupActions.leaveText' | 'groupActions.newLinkText' | 'groupActions.deleteText';
  confirm: 'groupActions.leave' | 'groupActions.newLinkConfirm' | 'groupActions.delete';
  keep: 'groupActions.stay' | 'groupActions.keepLink' | 'groupActions.keepGroup';
  isForAdmins: boolean;
  send: (context: Context) => Promise<Outcome>;
  refusalText?: (context: Context) => (error: unknown) => string;
}

// Leaving is refused for the last admin only, and alone there is nobody to hand the group to.
const lastAdminText =
  ({ state }: Context) =>
  (error: unknown) => {
    const isAlone = state.group.memberCount === 1;
    return statusErrorText(error, { 409: isAlone ? 'members.alone' : 'members.onlyAdmin' });
  };

export const ACTIONS: Record<ActionName, Action> = {
  leave: {
    title: 'groupActions.leaveTitle',
    text: 'groupActions.leaveText',
    confirm: 'groupActions.leave',
    keep: 'groupActions.stay',
    isForAdmins: false,
    send: async ({ state, myId, leave }) => {
      await sendChange(() => removeMember(state.group.id, myId), state.reload);
      leave();
      return 'leaving';
    },
    refusalText: lastAdminText,
  },
  newLink: {
    title: 'groupActions.newLinkTitle',
    text: 'groupActions.newLinkText',
    confirm: 'groupActions.newLinkConfirm',
    keep: 'groupActions.keepLink',
    isForAdmins: true,
    send: async ({ state, linkMade }) => {
      const send = () => replaceInviteCode(state.group.id);
      state.showGroup(await sendChange(send, state.reload));
      linkMade();
    },
  },
  delete: {
    title: 'groupActions.deleteTitle',
    text: 'groupActions.deleteText',
    confirm: 'groupActions.delete',
    keep: 'groupActions.keepGroup',
    isForAdmins: true,
    send: async ({ state, leave }) => {
      await sendChange(() => deleteGroup(state.group.id), state.reload);
      leave();
      return 'leaving';
    },
  },
};
