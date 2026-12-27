import { useState, type SubmitEvent } from 'react';
import type { statusErrorText } from '@/lib/error-text';
import { NO_FAILURE, toFailure, type Failure, type FieldErrors } from '@/lib/form-failure';
import { t } from '@/lib/messages';
import { useFocusOnFailure } from '@/lib/useFocusOnFailure';
import { useSendState } from '@/lib/useSendState';

type Values = Record<string, string>;

interface AuthFormOptions<F extends string> {
  /** Every field of the form, all of them required. */
  fields: readonly F[];
  send: (values: Record<F, string>) => Promise<void>;
  errorTexts: Parameters<typeof statusErrorText>[1];
}

function emptyFields(fields: readonly string[], values: Values): FieldErrors {
  const empty = fields.filter((field) => !values[field]?.trim());
  return Object.fromEntries(empty.map((field) => [field, t('errors.field.required')]));
}

function valuesOf<F extends string>(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form)) as Record<F, string>;
}

function useFormState() {
  const { isSending, isPending, setSending } = useSendState();
  const [failure, setFailure] = useState(NO_FAILURE);
  const formRef = useFocusOnFailure(failure);

  const start = () => {
    setSending(true);
    setFailure(NO_FAILURE);
  };
  const fail = (next: Failure) => {
    setSending(false);
    setFailure(next);
  };
  return { formRef, isSending, isPending, failure, start, fail };
}

function useSubmit<F extends string>({ fields, send, errorTexts }: AuthFormOptions<F>) {
  const { formRef, isSending, isPending, failure, start, fail } = useFormState();

  // After a success the button stays pending until the next screen replaces this one.
  const submit = async (values: Record<F, string>) => {
    const missing = emptyFields(fields, values);
    if (Object.keys(missing).length > 0) return fail({ fieldErrors: missing });
    start();
    try {
      await send(values);
    } catch (error) {
      fail(toFailure(fields, error, errorTexts));
    }
  };
  return { formRef, isSending, isPending, failure, submit };
}

export function useAuthForm<F extends string>(options: AuthFormOptions<F>) {
  const { formRef, isSending, isPending, failure, submit } = useSubmit(options);

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isSending.current) void submit(valuesOf<F>(event.currentTarget));
  };

  return { formRef, onSubmit, isPending, ...failure };
}
