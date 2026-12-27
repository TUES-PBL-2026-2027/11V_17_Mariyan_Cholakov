import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GamesScreen } from '@/components/games/GamesScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('games.title') };

export default function GamesPage() {
  // The filters are read from the address, which needs a Suspense boundary to prerender.
  return (
    <Suspense>
      <GamesScreen />
    </Suspense>
  );
}
