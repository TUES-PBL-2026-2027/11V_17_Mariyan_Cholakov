'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { boot } from '@/lib/boot';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { BallPhoto } from './BallPhoto';
import { Splash } from './Splash';
import { WelcomeStage } from './WelcomeStage';

function Actions() {
  return (
    <>
      <Button href="/register" size="large">
        {t('welcome.start')}
      </Button>
      <p className="mt-3.5 flex min-h-11 flex-wrap items-center justify-center gap-x-1.5 text-secondary text-on-photo/80">
        {t('welcome.haveAccount')}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center px-1 font-semibold text-on-photo underline decoration-on-photo/55 underline-offset-4 transition-opacity hover:opacity-80"
        >
          {t('welcome.logIn')}
        </Link>
      </p>
    </>
  );
}

export function Welcome() {
  // The splash and the entrance belong to opening the app, not to coming back to this screen.
  const [isCold] = useState(() => !boot.isDone());
  return (
    <main
      data-theme="light"
      className="relative isolate flex flex-1 flex-col overflow-clip bg-photo-ground px-5 pt-[calc(env(safe-area-inset-top)+18px)] pb-[calc(env(safe-area-inset-bottom)+16px)] tracking-normal text-on-photo"
    >
      {isCold && <Splash />}
      <BallPhoto motion={isCold ? 'animate-court' : 'animate-court-still'} />
      <div className="flex min-h-11 items-center">
        <Logo tone="onPhoto" className="h-[25px] w-auto" />
      </div>
      <WelcomeStage isCold={isCold} />
      <div
        className={cx(
          'pt-2 pb-7 text-shadow-photo [@media(max-height:780px)]:mt-auto',
          isCold && 'animate-rise',
        )}
      >
        <h1 className="text-[2.875rem] leading-[0.96] font-[820] tracking-[-0.04em] text-balance wrap-break-word">
          {t('welcome.title')}
        </h1>
      </div>
      <div className={cx(isCold && 'animate-rise-late')}>
        <Actions />
      </div>
    </main>
  );
}
