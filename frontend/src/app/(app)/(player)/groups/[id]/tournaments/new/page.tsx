import type { Metadata } from 'next';
import { NewTournamentScreen } from '@/components/tournaments/NewTournamentScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('tournaments.new') };

export default async function NewTournamentPage({
  params,
}: PageProps<'/groups/[id]/tournaments/new'>) {
  const { id } = await params;
  return <NewTournamentScreen key={id} id={id} />;
}
