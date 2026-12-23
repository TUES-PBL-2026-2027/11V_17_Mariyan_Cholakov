import { Suspense } from 'react';
import { RedirectSignedIn } from '@/components/auth/RedirectSignedIn';
import { Welcome } from '@/components/welcome/Welcome';

export default function WelcomePage() {
  return (
    <>
      <Suspense>
        <RedirectSignedIn />
      </Suspense>
      <Welcome />
    </>
  );
}
