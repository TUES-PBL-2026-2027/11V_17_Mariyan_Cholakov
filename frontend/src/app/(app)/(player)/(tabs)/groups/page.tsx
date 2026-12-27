import type { Metadata } from 'next';
import { GroupsScreen } from '@/components/groups/GroupsScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('groups.title') };

export default function GroupsPage() {
  return <GroupsScreen />;
}
