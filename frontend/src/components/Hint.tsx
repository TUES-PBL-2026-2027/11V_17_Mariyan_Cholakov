import type { ReactNode } from 'react';
import { Icon } from './Icon';

/** A quiet sentence that explains what happens next. */
export function Hint({ icon, children }: { icon?: 'groups' | 'shield'; children: ReactNode }) {
  return (
    <p className="flex gap-2 text-[0.8125rem] text-pretty text-ink-2">
      {icon && <Icon name={icon} size="small" />}
      <span>{children}</span>
    </p>
  );
}
