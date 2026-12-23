import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { ApiError, type FieldProblem } from '@/lib/api';
import { fieldProblemText, statusErrorText } from '@/lib/error-text';
import { t } from '@/lib/messages';

type Values = Record<string, string>;
type FieldErrors = Partial<Record<string, string>>;

interface Failure {
  fieldErrors: FieldErrors;
  formError?: string;
}

interface AuthFormOptions<F extends string> {
  /** Every field of the form, all of them required. */
  fields: readonly F[];
  send: (values: Record<F, string>) => Promise<void>;
  errorTexts: Parameters<typeof statusErrorText>[1];
}

const NO_FAILURE: Failure = { fieldErrors: {} };

function emptyFields(fields: readonly string[], values: Values): FieldErrors {
  const empty = fields.filter((field) => !values[field]?.trim());
  return Object.fromEntries(empty.map((field) => [field, t('errors.field.required')]));
}

// A field can break several rules at once; the first one is enough to act on.
function byField(fields: readonly string[], problems: FieldProblem[]): FieldErrors {
  const known = problems.filter(({ field }) => fields.includes(field)).reverse();
  return Object.fromEntries(known.map((problem) => [problem.field, fieldProblemText(problem)]));
}

function toFailure(
  fields: readonly string[],
  error: unknown,
  texts: AuthFormOptions<string>['errorTexts'],
) {
  const fieldErrors = error instanceof ApiError ? byField(fields, error.fieldErrors) : {};
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };
  return { fieldErrors, formError: statusErrorText(error, texts) };
}

function useFocusOnFailure(failure: Failure) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [failure]);
  return formRef;
}

function useSendState() {
  const isSending = useRef(false);
  const [isPending, setPending] = useState(false);
  const [failure, setFailure] = useState(NO_FAILURE);
  const formRef = useFocusOnFailure(failure);

  const start = () => {
    isSending.current = true;
    setPending(true);
    setFailure(NO_FAILURE);
  };
  const fail = (next: Failure) => {
    isSending.current = false;
    setPending(false);
    setFailure(next);
  };
  return { formRef, isSending, isPending, failure, start, fail };
}

export function useAuthForm<F extends string>({ fields, send, errorTexts }: AuthFormOptions<F>) {
  const { formRef, isSending, isPending, failure, start, fail } = useSendState();

  // After a success the button stays pending until the next screen replaces this one.
  async function submit(values: Record<F, string>) {
    const missing = emptyFields(fields, values);
    if (Object.keys(missing).length > 0) return fail({ fieldErrors: missing });
    start();
    try {
      await send(values);
    } catch (error) {
      fail(toFailure(fields, error, errorTexts));
    }
  }

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending.current) return;
    void submit(Object.fromEntries(new FormData(event.currentTarget)) as Record<F, string>);
  };

  return { formRef, onSubmit, isPending, ...failure };
}
