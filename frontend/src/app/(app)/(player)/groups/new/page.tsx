import type { Metadata } from 'next';
import { NewGroupScreen } from '@/components/groups/NewGroupScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('groupForm.title') };

export default function NewGroupPage() {
  return <NewGroupScreen />;
}
