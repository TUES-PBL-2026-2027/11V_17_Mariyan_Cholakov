'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { getMe, type Account } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { AccountContext } from './AccountContext';

type Result = { account: Account } | { error: unknown } | null;

function useMe() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>(null);

  useEffect(() => {
    let isCurrent = true;
    getMe().then(
      (account) => isCurrent && setResult({ account }),
      (error: unknown) => isCurrent && setResult({ error }),
    );
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  const retry = () => {
    setResult(null);
    setAttempt((count) => count + 1);
  };
  return { result, retry };
}

/** Asking for the account on arrival also finds an expired token at once. */
export function AccountLoader({ children }: { children: ReactNode }) {
  const { result, retry } = useMe();

  if (!result) return null;
  if ('error' in result) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4">
        <ErrorMessage>{errorText(result.error)}</ErrorMessage>
        <Button variant="secondary" onClick={retry}>
          {t('account.retry')}
        </Button>
      </main>
    );
  }
  return <AccountContext value={result.account}>{children}</AccountContext>;
}
