'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { BUTTONS, SECTIONS } from './content';
import { GallerySection } from './GallerySection';

export function ButtonsDemo() {
  const [isSaving, setSaving] = useState(false);
  return (
    <GallerySection title={SECTIONS.buttons}>
      <div className="flex flex-wrap gap-3 px-4">
        <Button>{BUTTONS.join}</Button>
        <Button variant="secondary">{BUTTONS.cancel}</Button>
        <Button disabled>{BUTTONS.disabled}</Button>
        <Button isPending>{BUTTONS.pending}</Button>
        <Button href="/">{BUTTONS.link}</Button>
      </div>
      <div className="mt-3 grid gap-3 px-4">
        <Button size="large" isPending={isSaving} onClick={() => setSaving(true)}>
          {BUTTONS.save}
        </Button>
        <Button size="large" variant="secondary" disabled>
          {BUTTONS.disabledLarge}
        </Button>
      </div>
      <div className="mt-4 border-t border-line bg-bar px-4 pt-3 pb-4">
        <Button size="large" isPinned>
          {BUTTONS.pinned}
        </Button>
      </div>
    </GallerySection>
  );
}
