import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RankingsScreen } from '@/components/rankings/RankingsScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('ranking.title') };

export default function RankingsPage() {
  // The filters are read from the address, which needs a Suspense boundary to prerender.
  return (
    <Suspense>
      <RankingsScreen />
    </Suspense>
  );
}
