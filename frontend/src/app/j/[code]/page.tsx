import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readInvitedGroup } from '@/components/join/group-preview';
import { InvitedGroupView } from '@/components/join/InvitedGroupView';
import { joinMetadata } from '@/components/join/join-metadata';
import { ShareUnavailable } from '@/components/share/ShareUnavailable';
import { t } from '@/lib/messages';

// A link is a private invitation. Chat apps still read its tags.
const ROBOTS = { index: false };

export async function generateMetadata({ params }: PageProps<'/j/[code]'>): Promise<Metadata> {
  const { code } = await params;
  const invited = await readInvitedGroup(code);
  if (invited.status === 'missing') notFound();
  if (invited.status === 'failed') return { robots: ROBOTS };
  return { ...joinMetadata(code, invited.value.name), robots: ROBOTS };
}

export default async function InvitationPage({ params }: PageProps<'/j/[code]'>) {
  const { code } = await params;
  const invited = await readInvitedGroup(code);
  if (invited.status === 'missing') notFound();
  if (invited.status === 'failed') {
    return <ShareUnavailable title={t('join.tab')} href={`/j/${code}`} error={invited.error} />;
  }
  return <InvitedGroupView code={code} group={invited.value} />;
}
