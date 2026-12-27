import type { Metadata } from 'next';
import { GameScreen } from '@/components/game/GameScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('game.tab') };

export default async function GamePage({ params }: PageProps<'/games/[id]'>) {
  const { id } = await params;
  return <GameScreen key={id} id={id} />;
}
