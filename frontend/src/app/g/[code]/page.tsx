import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { shareMetadata } from '@/components/share/share-metadata';
import { readSharedGame } from '@/components/share/shared-game';
import { SharedGameView } from '@/components/share/SharedGameView';
import { ShareUnavailable } from '@/components/share/ShareUnavailable';
import { t } from '@/lib/messages';

// A link is a private invitation. Chat apps still read its tags.
const ROBOTS = { index: false };

export async function generateMetadata({ params }: PageProps<'/g/[code]'>): Promise<Metadata> {
  const { code } = await params;
  const shared = await readSharedGame(code);
  if (shared.status === 'missing') notFound();
  if (shared.status === 'failed') return { robots: ROBOTS };
  return { ...shareMetadata(code, shared.game, shared.state), robots: ROBOTS };
}

export default async function SharePage({ params }: PageProps<'/g/[code]'>) {
  const { code } = await params;
  const shared = await readSharedGame(code);
  if (shared.status === 'missing') notFound();
  if (shared.status === 'failed') {
    return <ShareUnavailable title={t('game.tab')} href={`/g/${code}`} error={shared.error} />;
  }
  return <SharedGameView code={code} game={shared.game} state={shared.state} />;
}
