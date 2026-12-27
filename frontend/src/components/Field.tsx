'use client';

import { useId, type ReactNode } from 'react';
import { cx } from '@/lib/class-names';
import { ErrorMessage } from './ErrorMessage';

const CONTROL_CLASSES =
  'min-h-[52px] w-full rounded-large bg-fill px-3.5 text-body ring-inset focus-visible:rounded-large focus-visible:outline-0 focus-visible:ring-2';

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
}

/** What the input or select of a field needs to be named, described and styled. */
export interface FieldControl {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
  className: string;
}

interface Props extends FieldProps {
  id?: string;
  children: (control: FieldControl) => ReactNode;
}

function useFieldIds({ id, hint, error }: Props) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  return {
    controlId,
    hintId: hint ? `${controlId}-hint` : undefined,
    errorId: error ? `${controlId}-error` : undefined,
  };
}

export function Field(props: Props) {
  const { label, hint, error, children } = props;
  const { controlId, hintId, errorId } = useFieldIds(props);
  const ring = error ? 'ring-[1.5px] ring-error' : 'ring-1 ring-line focus-visible:ring-green';
  return (
    <div className="grid gap-2">
      <label htmlFor={controlId} className="text-secondary font-[650]">
        {label}
      </label>
      {children({
        id: controlId,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': cx(hintId, errorId) || undefined,
        className: cx(CONTROL_CLASSES, ring),
      })}
      {hint && (
        <p id={hintId} className="text-secondary text-ink-2">
          {hint}
        </p>
      )}
      {errorId && <ErrorMessage id={errorId}>{error}</ErrorMessage>}
    </div>
  );
}
