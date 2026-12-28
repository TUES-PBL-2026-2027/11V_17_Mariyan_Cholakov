import type { ReactNode } from 'react';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';
import { PinnedBar } from './PinnedBar';

interface SubmitBarProps {
  label: ReactNode;
  isPending: boolean;
  /** What was refused that belongs to no field. */
  error?: string;
  /** Lets the field the error is about point to it. */
  errorId?: string;
  /** For a form whose refusals are sentences, which pinned would cover a short screen. */
  isTall?: boolean;
  /** The id of the form, where the bar stands outside it. */
  form?: string;
}

/** A form's one button, pinned to the bottom of the screen. */
export function SubmitBar({ label, isPending, error, errorId, isTall, form }: SubmitBarProps) {
  return (
    <PinnedBar isTall={isTall}>
      {error && <ErrorMessage id={errorId}>{error}</ErrorMessage>}
      <Button type="submit" form={form} size="large" isPinned isPending={isPending}>
        {label}
      </Button>
    </PinnedBar>
  );
}
