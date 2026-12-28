import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyGamesScreen } from '@/components/my-games/MyGamesScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('myGames.title') };

export default function MyGamesRoute() {
  // The tab is read from the address, which needs a Suspense boundary to prerender.
  return (
    <Suspense>
      <MyGamesScreen />
    </Suspense>
  );
}
