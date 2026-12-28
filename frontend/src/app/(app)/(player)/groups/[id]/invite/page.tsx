import type { Metadata } from 'next';
import { InviteScreen } from '@/components/groups/InviteScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('invite.title') };

export default async function InvitePage({ params }: PageProps<'/groups/[id]/invite'>) {
  const { id } = await params;
  return <InviteScreen key={id} id={id} />;
}
