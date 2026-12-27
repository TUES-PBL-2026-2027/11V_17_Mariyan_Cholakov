import type { Metadata } from 'next';
import { ScoreScreen } from '@/components/score/ScoreScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('score.title') };

export default async function ScorePage({ params }: PageProps<'/games/[id]/score'>) {
  const { id } = await params;
  return <ScoreScreen key={id} id={id} />;
}
