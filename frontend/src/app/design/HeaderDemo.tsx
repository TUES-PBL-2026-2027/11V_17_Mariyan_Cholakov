'use client';

import { useState } from 'react';
import { Header } from '@/components/Header';
import { tabPanelProps, Tabs } from '@/components/Tabs';
import { HEADER, RANKING_SCOPES, SECTIONS } from './content';
import { GallerySection } from './GallerySection';

export function HeaderDemo() {
  const [scope, setScope] = useState<(typeof RANKING_SCOPES)[number]['value']>('city');
  return (
    <GallerySection title={SECTIONS.headerBack}>
      <Header title={HEADER.title} sub={HEADER.sub} back={{}}>
        <Tabs
          id="demo-scope"
          label={HEADER.scopeLegend}
          tabs={RANKING_SCOPES}
          value={scope}
          onChange={setScope}
        />
      </Header>
      <div {...tabPanelProps('demo-scope', scope)} className="sr-only" />
    </GallerySection>
  );
}
