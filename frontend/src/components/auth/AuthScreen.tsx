import { Suspense, type ReactNode } from 'react';
import court from '@/assets/court.jpg';
import { BackButton } from '@/components/BackButton';
import { Logo } from '@/components/Logo';
import { CourtPhoto } from '@/components/welcome/CourtPhoto';
import { RedirectSignedIn } from './RedirectSignedIn';

interface AuthScreenProps {
  title: string;
  children: ReactNode;
}

function Panel({ title, children }: AuthScreenProps) {
  return (
    <section
      aria-labelledby="auth-title"
      className="animate-sheet-up rounded-t-sheet bg-sheet px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+16px)] text-ink shadow-sheet"
    >
      <div
        aria-hidden="true"
        className="mx-auto mb-[18px] h-[5px] w-[38px] rounded-full bg-handle"
      />
      <h1 id="auth-title" className="text-title">
        {title}
      </h1>
      <Suspense>
        <RedirectSignedIn />
        {children}
      </Suspense>
    </section>
  );
}

/** The court photo with a panel over it, shared by logging in and creating an account. */
export function AuthScreen({ title, children }: AuthScreenProps) {
  return (
    <main
      data-theme="light"
      className="relative isolate flex flex-1 flex-col overflow-clip tracking-normal"
    >
      <CourtPhoto src={court} sizes="150vh" motion="animate-court-still" />
      <div className="absolute inset-0 -z-10 bg-(image:--photo-scrim-sign-in)" />
      <div className="flex-1 px-5 pt-[calc(env(safe-area-inset-top)+10px)] pb-6">
        <BackButton href="/" className="-ml-2.5 bg-photo-glass text-on-photo backdrop-blur-md" />
        <Logo tone="onPhoto" className="mt-[max(16px,calc(14svh-54px))] h-[63px] w-auto" />
      </div>
      <Panel title={title}>{children}</Panel>
    </main>
  );
}
