import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TournamentScreen } from '@/components/tournaments/TournamentScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('tournaments.tab') };

export default async function TournamentPage({ params }: PageProps<'/tournaments/[id]'>) {
  const { id } = await params;
  // The tab is read from the address, which needs a Suspense boundary.
  return (
    <Suspense>
      <TournamentScreen key={id} id={id} />
    </Suspense>
  );
}
