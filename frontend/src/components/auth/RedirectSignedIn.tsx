'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { nextPath } from '@/lib/next-path';
import { useSession } from '@/lib/session';

/** The one way off the signed-out screens, so signing in only has to store the token. */
export function RedirectSignedIn() {
  const next = useSearchParams().get('next');
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'signedIn') router.replace(nextPath(next));
  }, [status, next, router]);

  return null;
}
