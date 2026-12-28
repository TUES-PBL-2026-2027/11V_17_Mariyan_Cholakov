'use client';

import { ErrorScreen } from '@/components/status/ErrorScreen';
import { t } from '@/lib/messages';

// Inside the tabs' layout, so the tab bar stays.
export default function TabError({ retry }: { retry: () => void }) {
  return (
    <ErrorScreen onRetry={retry} home={{ href: '/games', label: t('failure.toGames') }} hasTabBar />
  );
}
