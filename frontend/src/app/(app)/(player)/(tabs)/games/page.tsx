import type { Metadata } from 'next';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { t } from '@/lib/messages';
import { SignOutButton } from './SignOutButton';

export const metadata: Metadata = { title: t('games.title') };

export default function GamesPage() {
  return (
    <>
      <Header title={t('games.title')} actions={<SignOutButton />} />
      <main>
        <EmptyState title={t('games.emptyTitle')} text={t('games.emptyText')} />
      </main>
    </>
  );
}
