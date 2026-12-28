import type { ReactNode } from 'react';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';
import { PinnedBar } from './PinnedBar';

interface SubmitBarProps {
  label: ReactNode;
  isPending: boolean;
  /** What was refused that belongs to no field. */
  error?: string;
  /** For a form whose refusals are sentences, which pinned would cover a short screen. */
  isTall?: boolean;
}

/** A form's one button, pinned to the bottom of the screen. */
export function SubmitBar({ label, isPending, error, isTall }: SubmitBarProps) {
  return (
    <PinnedBar isTall={isTall}>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button type="submit" size="large" isPinned isPending={isPending}>
        {label}
      </Button>
    </PinnedBar>
  );
}
