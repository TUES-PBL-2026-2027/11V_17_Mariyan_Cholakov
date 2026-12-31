import type { ReactNode } from 'react';
import { cx } from '@/lib/class-names';

// A bar full of text would cover a short screen, or any screen at a large text size. Where the
// screen is under 32rem high it is pushed far enough down never to stick, and scrolls with the page.
const UNSTICKS = 'bottom-[min(0px,calc((100dvh-32rem)*100))]';

interface PinnedBarProps {
  /** For a bar with sentences above its button. */
  isTall?: boolean;
  children: ReactNode;
}

/** The bar at the bottom of a screen that holds its one large button. */
export function PinnedBar({ isTall, children }: PinnedBarProps) {
  return (
    <div
      data-pinned-bar
      className={cx(
        '@container sticky mt-auto grid gap-2.5 border-t border-line bg-bar px-4 pt-2.5 pb-[max(12px,calc(env(safe-area-inset-bottom)-16px))] backdrop-blur-xl backdrop-saturate-180',
        isTall ? UNSTICKS : 'bottom-0',
      )}
    >
      {children}
    </div>
  );
}
