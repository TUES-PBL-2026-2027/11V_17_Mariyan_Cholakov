import { useState } from 'react';
import { NO_FAILURE, toFailure, type Failure } from '@/lib/form-failure';
import { t } from '@/lib/messages';
import { useFocusOnFailure } from '@/lib/useFocusOnFailure';
import { useSendState } from '@/lib/useSendState';
import type { Draft } from './draft';
import { useSettingsRequests, type Saved } from './useSettingsRequests';

const FIELDS = ['displayName', 'districtId', 'birthYear', 'ntrp'] as const;
const ERROR_TEXTS = { 409: 'settings.conflict' } as const;

function combine(results: PromiseSettledResult<unknown>[]): Failure {
  const failures = results
    .filter((result) => result.status === 'rejected')
    .map((result) => toFailure(FIELDS, result.reason, ERROR_TEXTS));
  return {
    fieldErrors: Object.assign({}, ...failures.map((failure) => failure.fieldErrors)),
    formError: failures.find((failure) => failure.formError)?.formError,
  };
}

function useOutcome() {
  const [failure, setFailure] = useState<Failure>(NO_FAILURE);
  const [isSaved, setSaved] = useState(false);
  const formRef = useFocusOnFailure(failure);
  const show = (next: Failure, isDone = false) => {
    setFailure(next);
    setSaved(isDone);
  };
  return { formRef, failure, isSaved, show };
}

export function useSettingsSave(saved: Saved) {
  const send = useSettingsRequests(saved);
  const { isSending, isPending, setSending } = useSendState();
  const { formRef, failure, isSaved, show } = useOutcome();

  const save = async (draft: Draft) => {
    if (isSending.current) return;
    if (!draft.displayName.trim()) {
      return show({ fieldErrors: { displayName: t('errors.field.required') } });
    }
    setSending(true);
    show(NO_FAILURE);
    const results = await Promise.allSettled(send(draft));
    setSending(false);
    const isDone = results.every((result) => result.status === 'fulfilled');
    show(combine(results), isDone);
  };
  const reset = () => show(NO_FAILURE);
  return { formRef, save, reset, isPending, isSaved, ...failure };
}
