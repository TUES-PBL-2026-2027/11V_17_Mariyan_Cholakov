import type { Metadata } from 'next';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('games.title') };

export default function GamesPage() {
  return (
    <>
      <Header title={t('games.title')} />
      <main>
        <EmptyState title={t('games.emptyTitle')} text={t('games.emptyText')} />
      </main>
    </>
  );
}
