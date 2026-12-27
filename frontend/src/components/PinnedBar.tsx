import type { ReactNode } from 'react';

/** The bar at the bottom of a screen that holds its one large button. */
export function PinnedBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 mt-auto grid gap-3 border-t border-line bg-bar px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] backdrop-blur-xl backdrop-saturate-180">
      {children}
    </div>
  );
}
