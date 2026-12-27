import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';
import { createGroup, type CreateGroupRequest } from '@/lib/api';
import { NO_FAILURE, toFailure, type Failure } from '@/lib/form-failure';
import { t } from '@/lib/messages';
import { newGroup } from '@/lib/new-group';
import { useFocusOnFailure } from '@/lib/useFocusOnFailure';
import { useSendState } from '@/lib/useSendState';

const FIELDS = ['name', 'description'];

/** Leads from the form to the new group's invite. */
function useShowInvite() {
  const router = useRouter();
  return (id: number) => {
    newGroup.remember(id);
    // Replaced, so that Back does not lead to the form.
    router.replace(`/groups/${id}/invite`);
  };
}

/** Creates the group once and moves to its invite, or keeps what has to be shown. */
function useCreateGroup() {
  const showInvite = useShowInvite();
  const { isSending, isPending, setSending } = useSendState();
  const [failure, setFailure] = useState<Failure>(NO_FAILURE);
  const formRef = useFocusOnFailure(failure);

  const create = async (request: CreateGroupRequest) => {
    if (isSending.current) return;
    setSending(true);
    setFailure(NO_FAILURE);
    try {
      // Stays pending until the page changes.
      showInvite((await createGroup(request)).id);
    } catch (error) {
      setSending(false);
      setFailure(toFailure(FIELDS, error, {}));
    }
  };
  return { formRef, failure, setFailure, isPending, create };
}

export function useGroupForm() {
  const [draft, setDraft] = useState({ name: '', description: '' });
  const { create, setFailure, ...state } = useCreateGroup();

  const edit = (change: Partial<typeof draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setFailure(NO_FAILURE);
  };
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!draft.name.trim()) {
      return setFailure({ fieldErrors: { name: t('groupForm.nameMissing') } });
    }
    void create(draft);
  };
  return { draft, edit, onSubmit, ...state };
}
