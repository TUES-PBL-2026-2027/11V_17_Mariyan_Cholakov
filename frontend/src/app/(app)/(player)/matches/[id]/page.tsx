import type { Metadata } from 'next';
import { MatchScreen } from '@/components/match/MatchScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('match.tab') };

export default async function MatchPage({ params }: PageProps<'/matches/[id]'>) {
  const { id } = await params;
  return <MatchScreen key={id} id={id} />;
}
