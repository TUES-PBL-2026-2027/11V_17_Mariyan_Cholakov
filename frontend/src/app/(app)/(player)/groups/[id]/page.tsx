import type { Metadata } from 'next';
import { GroupScreen } from '@/components/groups/GroupScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('group.tab') };

export default async function GroupPage({ params }: PageProps<'/groups/[id]'>) {
  const { id } = await params;
  return <GroupScreen key={id} id={id} />;
}
