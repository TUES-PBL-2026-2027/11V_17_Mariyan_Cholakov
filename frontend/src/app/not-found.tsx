import type { Metadata } from 'next';
import { NotFoundScreen } from '@/components/not-found/NotFoundScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('notFound.pageTitle') };

export default function NotFound() {
  return <NotFoundScreen />;
}
