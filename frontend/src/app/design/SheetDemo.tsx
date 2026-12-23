'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { RATING_HELP, SECTIONS } from './content';
import { GallerySection } from './GallerySection';

export function SheetDemo() {
  const [isOpen, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <GallerySection title={SECTIONS.sheet}>
      <div className="px-4">
        <Button size="large" variant="secondary" onClick={() => setOpen(true)}>
          {RATING_HELP.title}
        </Button>
      </div>
      <Sheet isOpen={isOpen} onClose={close} title={RATING_HELP.title}>
        <p className="text-body text-ink-2">{RATING_HELP.text}</p>
        <div className="mt-6">
          <Button size="large" isPinned onClick={close}>
            {RATING_HELP.close}
          </Button>
        </div>
      </Sheet>
    </GallerySection>
  );
}
