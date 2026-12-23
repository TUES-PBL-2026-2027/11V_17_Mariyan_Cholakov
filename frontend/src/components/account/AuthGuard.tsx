'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { withNext } from '@/lib/next-path';
import { useSession } from '@/lib/session';
import { AccountLoader } from './AccountLoader';

/** Shows its screens to a signed-in player only, and nothing of them before that is known. */
export function AuthGuard({ children }: { children: ReactNode }) {
  const session = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session.status !== 'signedOut') return;
    const { pathname, search } = window.location;
    router.replace(withNext('/login', `${pathname}${search}`));
  }, [session.status, router]);

  if (session.status !== 'signedIn') return null;
  // The key drops the loaded account when another tab signs in as someone else.
  return <AccountLoader key={session.token}>{children}</AccountLoader>;
}
