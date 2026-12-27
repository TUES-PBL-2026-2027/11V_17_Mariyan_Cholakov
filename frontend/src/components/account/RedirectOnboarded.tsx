'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { nextPath } from '@/lib/next-path';
import { useProfile } from './AccountContext';

/** The one way out of onboarding, so finishing it only has to set the profile. */
export function RedirectOnboarded({ children }: { children: ReactNode }) {
  const next = useSearchParams().get('next');
  const { profile } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (profile) router.replace(nextPath(next));
  }, [profile, next, router]);

  return profile ? null : children;
}
