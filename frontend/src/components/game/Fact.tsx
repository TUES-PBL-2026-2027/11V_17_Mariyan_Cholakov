import type { ReactNode } from 'react';
import { Icon } from '@/components/Icon';

interface FactProps {
  icon: 'rankings' | 'clock' | 'pin' | 'court' | 'groups';
  aside?: ReactNode;
  children: ReactNode;
}

/** One row of what there is to know about a game. */
export function Fact({ icon, aside, children }: FactProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line py-[1.125rem]">
      {/* Together, so that the icon stays beside its text when something taller shares the row. */}
      <div className="flex min-w-0 gap-3">
        <Icon name={icon} />
        <div className="min-w-0 font-bold wrap-anywhere">{children}</div>
      </div>
      {aside && <div className="ml-auto">{aside}</div>}
    </li>
  );
}
