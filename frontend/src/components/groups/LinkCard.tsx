import type { ReactNode } from 'react';

/** A card with an invite link and the one thing to do with it. */
export function LinkCard({ children, action }: { children: ReactNode; action: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-large bg-card py-3 pr-3 pl-3.5 ring-1 ring-line ring-inset">
      <div className="min-w-0 flex-[1_1_8rem] wrap-anywhere">{children}</div>
      <div className="ml-auto">{action}</div>
    </div>
  );
}
