import type { Metadata } from 'next';
import { DisputeScreen } from '@/components/match/DisputeScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('dispute.title') };

export default async function DisputePage({ params }: PageProps<'/matches/[id]/dispute'>) {
  const { id } = await params;
  return <DisputeScreen key={id} id={id} />;
}
