import type { Metadata } from 'next';
import { OfflineScreen } from '@/components/status/OfflineScreen';
import { t } from '@/lib/messages';

// Without the site's preview picture, which the offline worker would keep for nothing.
export const metadata: Metadata = {
  title: t('offline.pageTitle'),
  robots: { index: false },
  openGraph: null,
  twitter: null,
};

export default function OfflinePage() {
  return <OfflineScreen />;
}
