import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Sheet } from '@/components/Sheet';
import { ApiError } from '@/lib/api';
import { errorText, fieldProblemText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useAsk } from '@/lib/useAsk';

/** A sheet with fields has no places of its own for errors, so the first field's text stands. */
export function fieldOrErrorText(error: unknown): string {
  const field = error instanceof ApiError ? error.fieldErrors[0] : undefined;
  return field ? fieldProblemText(field) : errorText(error);
}

interface FormProps {
  submitLabel: string;
  send: () => Promise<void>;
  onClose: () => void;
  /** Tells one opening from the next, so that an old refusal is not shown again. */
  askId: number;
  /** False until there is something to send. */
  isReady?: boolean;
  /** What to say when sending was refused. */
  refusalText?: (error: unknown) => string;
  children: ReactNode;
}

function Form(props: FormProps) {
  const { submitLabel, send, onClose, askId, isReady = true, children } = props;
  const { refusalText = fieldOrErrorText } = props;
  const sendAndClose = async () => {
    await send();
    onClose();
  };
  const { ask, isPending, refusal } = useAsk({ askId, send: sendAndClose, refusalText });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask();
  };
  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {children}
      {refusal && <ErrorMessage>{refusal}</ErrorMessage>}
      <div className="mt-1 grid gap-3">
        <Button type="submit" size="large" isPinned isPending={isPending} disabled={!isReady}>
          {submitLabel}
        </Button>
        <Button size="large" variant="secondary" isPinned disabled={isPending} onClick={onClose}>
          {t('tournaments.cancel')}
        </Button>
      </div>
    </form>
  );
}

export function FormSheet(props: FormProps & { isOpen: boolean; title: string }) {
  const { isOpen, title, ...form } = props;
  return (
    <Sheet isOpen={isOpen} onClose={form.onClose} title={title}>
      <Form {...form} />
    </Sheet>
  );
}
