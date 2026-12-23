'use client';

import { useState } from 'react';
import { Chip } from '@/components/Chip';
import { Segmented } from '@/components/Segmented';
import { DISPUTE_REASONS, SECTIONS, SELECTION } from './content';
import { GallerySection } from './GallerySection';

function ChipsDemo() {
  const [isOpen, setOpen] = useState(false);
  const [isNearby, setNearby] = useState(false);
  return (
    <div className="flex flex-wrap gap-2.5 px-4 pt-4">
      <Chip isExpanded={isOpen} isOn hasChevron onClick={() => setOpen(!isOpen)}>
        {SELECTION.level}
      </Chip>
      <Chip isExpanded={false} hasChevron onClick={() => setOpen(false)}>
        {SELECTION.date}
      </Chip>
      <Chip isPressed={isNearby} onClick={() => setNearby(!isNearby)}>
        {SELECTION.distance}
      </Chip>
    </div>
  );
}

export function ControlsDemo() {
  const [reason, setReason] = useState<(typeof DISPUTE_REASONS)[number]['value']>('score');
  return (
    <GallerySection title={SECTIONS.selection}>
      <div className="px-4">
        <Segmented
          legend={SELECTION.reasonLegend}
          options={DISPUTE_REASONS}
          value={reason}
          onChange={setReason}
        />
      </div>
      <ChipsDemo />
    </GallerySection>
  );
}
