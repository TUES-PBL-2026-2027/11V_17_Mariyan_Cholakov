import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';
import { PinnedBar } from './PinnedBar';

interface SubmitBarProps {
  label: string;
  isPending: boolean;
  /** What was refused that belongs to no field. */
  error?: string;
}

/** A form's one button, pinned to the bottom of the screen. */
export function SubmitBar({ label, isPending, error }: SubmitBarProps) {
  return (
    <PinnedBar>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button type="submit" size="large" isPinned isPending={isPending}>
        {label}
      </Button>
    </PinnedBar>
  );
}
