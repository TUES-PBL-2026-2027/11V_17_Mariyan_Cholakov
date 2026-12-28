'use client';

import { ErrorScreen } from '@/components/status/ErrorScreen';
import { t } from '@/lib/messages';

export default function ScreenError({ retry }: { retry: () => void }) {
  return <ErrorScreen onRetry={retry} home={{ href: '/games', label: t('failure.toGames') }} />;
}
