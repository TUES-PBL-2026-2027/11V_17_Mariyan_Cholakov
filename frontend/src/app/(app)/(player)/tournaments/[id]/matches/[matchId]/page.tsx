import type { Metadata } from 'next';
import { TournamentMatchScreen } from '@/components/tournaments/TournamentMatchScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('match.tab') };

export default async function TournamentMatchPage({
  params,
}: PageProps<'/tournaments/[id]/matches/[matchId]'>) {
  const { id, matchId } = await params;
  return <TournamentMatchScreen key={matchId} id={id} matchId={matchId} />;
}
