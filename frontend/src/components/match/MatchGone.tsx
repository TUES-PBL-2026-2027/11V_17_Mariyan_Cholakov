import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { NotAvailable } from '@/components/NotAvailable';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';

export function MatchGone() {
  return (
    <NotAvailable
      header={t('match.tab')}
      title={t('match.missingTitle')}
      text={t('match.missingText')}
      action={<Button href="/games">{t('match.toGames')}</Button>}
    />
  );
}

export function Pending({ children }: { children: ReactNode }) {
  return (
    <>
      <Header title={t('match.tab')} back={backTarget()} />
      <main>{children}</main>
    </>
  );
}

export function MatchFailed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Pending>
      <div className="pt-9">
        <LoadError error={error} onRetry={onRetry} />
      </div>
    </Pending>
  );
}
