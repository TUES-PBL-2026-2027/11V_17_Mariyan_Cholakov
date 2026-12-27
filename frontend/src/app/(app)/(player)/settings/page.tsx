import type { Metadata } from 'next';
import { SettingsScreen } from '@/components/settings/SettingsScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('settings.title') };

export default function SettingsPage() {
  return <SettingsScreen />;
}
