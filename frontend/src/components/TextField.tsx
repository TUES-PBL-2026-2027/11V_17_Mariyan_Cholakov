'use client';

import { useId, type ComponentProps } from 'react';
import { cx } from '@/lib/class-names';
import { ErrorMessage } from './ErrorMessage';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  hint?: string;
  error?: string;
}

const INPUT_CLASSES =
  'min-h-[52px] w-full rounded-large bg-fill px-3.5 text-body ring-inset focus-visible:rounded-large focus-visible:outline-0 focus-visible:ring-2';

export function TextField({ label, hint, error, id, ...input }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint && `${inputId}-hint`;
  const errorId = error && `${inputId}-error`;
  return (
    <div className="grid gap-2">
      <label htmlFor={inputId} className="text-secondary font-[650]">
        {label}
      </label>
      <input
        {...input}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={cx(hintId, errorId) || undefined}
        className={cx(
          INPUT_CLASSES,
          error ? 'ring-[1.5px] ring-error' : 'ring-1 ring-line focus-visible:ring-green',
        )}
      />
      {hint && (
        <p id={hintId} className="text-secondary text-ink-2">
          {hint}
        </p>
      )}
      {errorId && <ErrorMessage id={errorId}>{error}</ErrorMessage>}
    </div>
  );
}
