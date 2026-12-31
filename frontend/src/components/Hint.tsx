import type { ReactNode } from 'react';

/** A quiet sentence that explains what happens next. */
export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-[0.8125rem] text-pretty text-ink-2">{children}</p>;
}
