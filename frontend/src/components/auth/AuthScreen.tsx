import { Suspense, type ReactNode } from 'react';
import { BackButton } from '@/components/BackButton';
import { Logo } from '@/components/Logo';
import { BallPhoto } from '@/components/welcome/BallPhoto';
import { RedirectSignedIn } from './RedirectSignedIn';

interface AuthScreenProps {
  title: string;
  children: ReactNode;
}

/** The form's sheet is as tall as the form, and the photo has the rest of the screen. */
export function AuthScreen({ title, children }: AuthScreenProps) {
  return (
    <main
      data-theme="light"
      className="relative isolate flex flex-1 flex-col overflow-clip bg-photo-ground tracking-normal"
    >
      <BallPhoto />
      <div className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-6">
        <BackButton
          href="/"
          className="-ml-2 bg-photo-glass text-on-photo backdrop-blur-md hover:bg-photo-glass/80"
        />
        <Logo tone="onPhoto" className="h-[24px] w-auto" />
      </div>
      <section
        aria-labelledby="auth-title"
        className="mt-auto animate-sheet-up rounded-t-[28px] bg-card px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+8px)] text-ink"
      >
        <h1
          id="auth-title"
          className="mb-4 text-[1.625rem] leading-[1.12] font-[760] tracking-[-0.03em]"
        >
          {title}
        </h1>
        <Suspense>
          <RedirectSignedIn />
          {children}
        </Suspense>
      </section>
    </main>
  );
}
