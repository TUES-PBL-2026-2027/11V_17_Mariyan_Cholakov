import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';

export function NotAvailable() {
  return (
    <>
      <Header title={t('game.tab')} back={backTarget()} />
      <main>
        <EmptyState
          title={t('game.missingTitle')}
          text={t('game.missingText')}
          action={<Button href="/games">{t('game.toGames')}</Button>}
        />
      </main>
    </>
  );
}
