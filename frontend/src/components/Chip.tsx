import type { ReactNode } from 'react';
import { cx } from '@/lib/class-names';
import { Icon } from './Icon';

interface CommonProps {
  children: ReactNode;
  hasChevron?: boolean;
  onClick: () => void;
}

/** A toggle is on while pressed. A chip that opens a choice is on while its filter is set. */
type ChipProps = CommonProps &
  (
    | { isPressed: boolean; isExpanded?: never; isOn?: never }
    | { isExpanded: boolean; isOn?: boolean; isPressed?: never }
  );

export function Chip(props: ChipProps) {
  const { children, hasChevron, onClick, isPressed, isExpanded, isOn } = props;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isPressed}
      aria-expanded={isExpanded}
      className={cx(
        'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-secondary font-[550] whitespace-nowrap ring-inset',
        (isPressed ?? isOn)
          ? 'bg-tint text-green ring-[1.5px] ring-green'
          : 'ring-1 ring-line-strong',
      )}
    >
      {children}
      {hasChevron && <Icon name="down" size="small" className="opacity-70" />}
    </button>
  );
}
