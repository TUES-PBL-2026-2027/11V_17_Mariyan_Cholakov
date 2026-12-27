import { useState, type SubmitEvent } from 'react';
import { NO_FAILURE } from '@/lib/form-failure';
import { t } from '@/lib/messages';
import { firstDraft, toRequest, type Draft } from './draft';
import { useGroupChoice } from './useGroupChoice';
import { useSendGame } from './useSendGame';

export function usePostForm(ntrp: number, askedGroupId: number | null) {
  // Taken once, so the times on offer do not change under the player's hand.
  const [now] = useState(() => new Date());
  const [draft, setDraft] = useState(() => ({ ...firstDraft(ntrp, now), groupId: askedGroupId }));
  const groups = useGroupChoice(draft.groupId);
  const { send, setFailure, ...state } = useSendGame();

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setFailure(NO_FAILURE);
  };
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (draft.clubId === null) {
      return setFailure({ fieldErrors: { clubId: t('post.clubMissing') } });
    }
    // A game meant for a group must not reach everyone because the groups are not here yet.
    if (groups.isUnchecked) {
      return setFailure({ fieldErrors: {}, formError: t('post.groupUnchecked') });
    }
    void send(toRequest({ ...draft, groupId: groups.ownId }, draft.clubId));
  };
  return { now, draft, groups, edit, onSubmit, ...state };
}
