import { useState, type SubmitEvent } from 'react';
import { NO_FAILURE } from '@/lib/form-failure';
import { t } from '@/lib/messages';
import { firstDraft, toRequest, type Draft } from './draft';
import { useSendGame } from './useSendGame';

export function usePostForm(ntrp: number) {
  // Taken once, so the times on offer do not change under the player's hand.
  const [now] = useState(() => new Date());
  const [draft, setDraft] = useState(() => firstDraft(ntrp, now));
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
    void send(toRequest(draft, draft.clubId));
  };
  return { now, draft, edit, onSubmit, ...state };
}
