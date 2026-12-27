'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { withNext } from '@/lib/next-path';
import { useProfile } from './AccountContext';

/** Sends a player without a profile to onboarding, which leads back here afterwards. */
export function RequireProfile({ children }: { children: ReactNode }) {
  const { profile } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (profile) return;
    const { pathname, search } = window.location;
    router.replace(withNext('/onboarding', `${pathname}${search}`));
  }, [profile, router]);

  return profile ? children : null;
}
