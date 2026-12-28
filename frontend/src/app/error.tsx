'use client';

import { ErrorScreen } from '@/components/status/ErrorScreen';
import { t } from '@/lib/messages';

export default function PublicError({ retry }: { retry: () => void }) {
  return <ErrorScreen onRetry={retry} home={{ href: '/', label: t('failure.toStart') }} />;
}
