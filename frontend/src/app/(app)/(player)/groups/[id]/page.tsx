import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GroupScreen } from '@/components/groups/GroupScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('group.tab') };

export default async function GroupPage({ params }: PageProps<'/groups/[id]'>) {
  const { id } = await params;
  // The tab is read from the address, which needs a Suspense boundary.
  return (
    <Suspense>
      <GroupScreen key={id} id={id} />
    </Suspense>
  );
}
