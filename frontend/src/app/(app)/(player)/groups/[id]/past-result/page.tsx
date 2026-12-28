import type { Metadata } from 'next';
import { PastResultScreen } from '@/components/past-result/PastResultScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('pastResult.title') };

export default async function PastResultPage({ params }: PageProps<'/groups/[id]/past-result'>) {
  const { id } = await params;
  return <PastResultScreen key={id} id={id} />;
}
