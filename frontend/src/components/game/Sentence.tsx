import type { ReactNode } from 'react';

/** A text that stands where a button would, and can be given its focus. */
export function Sentence({ children }: { children: ReactNode }) {
  return (
    <p
      data-focus
      tabIndex={-1}
      className="py-3 text-center font-semibold text-ink-2 outline-hidden"
    >
      {children}
    </p>
  );
}
