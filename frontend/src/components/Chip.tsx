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
      // The button is a finger tall; the pill drawn in it is smaller.
      className="group inline-flex min-h-11 cursor-pointer items-center text-[0.8125rem] font-[550] whitespace-nowrap"
    >
      <span
        className={cx(
          'inline-flex min-h-8.5 items-center gap-1.5 rounded-full px-3 transition-colors ring-inset [&_svg]:size-3.5',
          (isPressed ?? isOn)
            ? 'bg-tint text-green ring-[1.5px] ring-green'
            : 'ring-1 ring-line-strong group-hover:bg-fill group-active:bg-fill',
        )}
      >
        {children}
        {hasChevron && <Icon name="down" size="small" className="shrink-0 opacity-70" />}
      </span>
    </button>
  );
}
