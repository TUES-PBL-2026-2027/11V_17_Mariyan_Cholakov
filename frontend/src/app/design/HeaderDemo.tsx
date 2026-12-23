'use client';

import { useState } from 'react';
import { Header } from '@/components/Header';
import { Segmented } from '@/components/Segmented';
import { HEADER, RANKING_SCOPES, SECTIONS } from './content';
import { GallerySection } from './GallerySection';

export function HeaderDemo() {
  const [scope, setScope] = useState<(typeof RANKING_SCOPES)[number]['value']>('city');
  return (
    <GallerySection title={SECTIONS.headerBack}>
      <Header title={HEADER.title} sub={HEADER.sub} back={{}}>
        <div className="pb-3">
          <Segmented
            legend={HEADER.scopeLegend}
            options={RANKING_SCOPES}
            value={scope}
            onChange={setScope}
          />
        </div>
      </Header>
    </GallerySection>
  );
}
