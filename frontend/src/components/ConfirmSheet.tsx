import type { ReactNode } from 'react';
import { t } from '@/lib/messages';
import { useAsk, type Ask } from '@/lib/useAsk';
import { useTapGuard } from '@/lib/useTapGuard';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';
import { Sheet } from './Sheet';

interface ConfirmProps extends Ask {
  /** What follows from going ahead. */
  children: ReactNode;
  confirmLabel: string;
  keepLabel: string;
  /** Going ahead is a good thing, such as agreeing on a score, and not a loss. */
  isPositive?: boolean;
  /** False once things have changed so that the action can no longer be taken. */
  isAllowed?: boolean;
  /** Holds the buttons deaf for a moment, where they open under the finger that asked. */
  isGuarded?: boolean;
  onClose: () => void;
}

/** The question and its two answers, for a sheet that asks before something is done. */
export function Confirm(props: ConfirmProps) {
  const { children, confirmLabel, keepLabel, isAllowed = true, onClose } = props;
  const { ask, isPending, refusal } = useAsk(props);
  const isDeaf = useTapGuard(props.isGuarded ?? false);
  return (
    <>
      {children}
      <div
        className="mt-5 grid gap-3"
        onClickCapture={(event) => {
          if (isDeaf) event.stopPropagation();
        }}
      >
        {refusal && <ErrorMessage>{refusal}</ErrorMessage>}
        {isAllowed && (
          <Button
            variant={props.isPositive ? 'primary' : 'danger'}
            size="large"
            isPinned
            isPending={isPending}
            onClick={ask}
          >
            {confirmLabel}
          </Button>
        )}
        {/* Keeping things as they were can't be promised once the request has left. */}
        <Button variant="neutral" size="large" isPinned disabled={isPending} onClick={onClose}>
          {isAllowed ? keepLabel : t('sheet.close')}
        </Button>
      </div>
    </>
  );
}

export function ConfirmSheet(props: ConfirmProps & { isOpen: boolean; title: string }) {
  const { isOpen, title, ...confirm } = props;
  return (
    <Sheet isOpen={isOpen} onClose={confirm.onClose} title={title}>
      <Confirm {...confirm} />
    </Sheet>
  );
}
