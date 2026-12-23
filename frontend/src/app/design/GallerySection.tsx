import type { ReactNode } from 'react';

interface GallerySectionProps {
  title: string;
  children: ReactNode;
}

export function GallerySection({ title, children }: GallerySectionProps) {
  return (
    <section aria-label={title} className="pt-9">
      <h2 className="mb-4 px-4 text-section">{title}</h2>
      {children}
    </section>
  );
}
