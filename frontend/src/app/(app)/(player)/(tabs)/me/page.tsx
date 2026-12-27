import type { Metadata } from 'next';
import { MeScreen } from '@/components/me/MeScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('me.title') };

export default function MePage() {
  return <MeScreen />;
}
