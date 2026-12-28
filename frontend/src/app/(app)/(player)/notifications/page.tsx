import type { Metadata } from 'next';
import { NotificationsScreen } from '@/components/notifications/NotificationsScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('notifications.title') };

export default function NotificationsPage() {
  return <NotificationsScreen />;
}
