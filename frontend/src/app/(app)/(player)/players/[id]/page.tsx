import type { Metadata } from 'next';
import { PlayerScreen } from '@/components/player/PlayerScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('player.tab') };

export default async function PlayerPage({ params }: PageProps<'/players/[id]'>) {
  const { id } = await params;
  return <PlayerScreen key={id} id={id} />;
}
