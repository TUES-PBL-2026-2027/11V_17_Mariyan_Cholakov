import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RedirectOnboarded } from '@/components/account/RedirectOnboarded';
import { Onboarding } from '@/components/onboarding/Onboarding';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('onboarding.title') };

export default function OnboardingPage() {
  return (
    <Suspense>
      <RedirectOnboarded>
        <Onboarding />
      </RedirectOnboarded>
    </Suspense>
  );
}
