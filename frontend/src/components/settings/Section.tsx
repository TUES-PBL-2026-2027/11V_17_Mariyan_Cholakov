import type { ReactNode } from 'react';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="px-4 pt-9">
      <h2 className="mb-4 text-section">{title}</h2>
      {children}
    </section>
  );
}
