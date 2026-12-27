import { useRef, useState, type SubmitEvent } from 'react';
import { useProfile } from '@/components/account/AccountContext';
import { saveProfile, type ProfileRequest } from '@/lib/api';
import { statusErrorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { NO_ANSWERS, STEPS, type Answers } from './steps';
import { useSteps } from './useSteps';

function isComplete(answers: Answers): answers is ProfileRequest {
  return STEPS.every((step) => answers[step.answer] !== null);
}

// The ref blocks a second press that arrives before the pending state is rendered.
function useSendState() {
  const isSending = useRef(false);
  const [isPending, setPending] = useState(false);
  const setSending = (next: boolean) => {
    isSending.current = next;
    setPending(next);
  };
  return { isSending, isPending, setSending };
}

/** Saves once however often it is asked, and stays pending until the screen is left. */
function useSave() {
  const { setProfile } = useProfile();
  const { isSending, isPending, setSending } = useSendState();
  const [error, setError] = useState<string>();

  const save = async (request: ProfileRequest) => {
    if (isSending.current) return;
    setSending(true);
    setError(undefined);
    try {
      setProfile(await saveProfile(request));
    } catch (failure) {
      setSending(false);
      setError(statusErrorText(failure, { 409: 'onboarding.conflict' }));
    }
  };
  return { save, isPending, error, clearError: () => setError(undefined) };
}

export function useOnboarding() {
  const [answers, setAnswers] = useState(NO_ANSWERS);
  const [missingStep, setMissingStep] = useState<number>();
  const { index, step, goNext } = useSteps(answers);
  const { save, isPending, error, clearError } = useSave();

  const answer = (change: Partial<Answers>) => {
    setAnswers((current) => ({ ...current, ...change }));
    setMissingStep(undefined);
    clearError();
  };
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (answers[step.answer] === null) return setMissingStep(index);
    if (index < STEPS.length - 1) return goNext();
    if (isComplete(answers)) void save(answers);
  };
  const missing = missingStep === index ? t(`onboarding.${step.name}.missing`) : undefined;
  return { answers, answer, index, step, onSubmit, isPending, missing, saveError: error };
}
