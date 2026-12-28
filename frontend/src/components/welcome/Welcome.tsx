'use client';

import Link from 'next/link';
import { useState } from 'react';
import courtTall from '@/assets/court-tall.jpg';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { boot } from '@/lib/boot';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { CourtPhoto } from './CourtPhoto';
import { Splash } from './Splash';

function Backdrop({ isCold }: { isCold: boolean }) {
  return (
    <>
      <CourtPhoto
        src={courtTall}
        sizes="150vh"
        className="-top-[95px] -bottom-11"
        motion={isCold ? 'animate-court' : 'animate-court-still'}
        isPreloaded
      />
      <div className="absolute inset-0 -z-10 bg-(image:--photo-scrim-welcome)" />
      <div className="absolute inset-0 -z-10 court-grain" />
    </>
  );
}

function Actions() {
  return (
    <>
      <Button href="/register" variant="onPhoto" size="large">
        {t('welcome.start')}
      </Button>
      <p className="mt-3.5 flex min-h-11 items-center justify-center gap-1.5 text-secondary">
        {t('welcome.haveAccount')}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center px-1 font-bold text-accent underline underline-offset-3"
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
      className="relative isolate flex flex-1 flex-col overflow-clip px-5 pt-[calc(env(safe-area-inset-top)+18px)] pb-[calc(env(safe-area-inset-bottom)+16px)] tracking-normal text-on-photo"
    >
      {isCold && <Splash />}
      <Backdrop isCold={isCold} />
      <div className="flex min-h-11 items-center">
        <Logo tone="onPhoto" className="h-[26px] w-auto" />
      </div>
      <div className={cx('mt-auto pt-8 pb-[26px] text-shadow-photo', isCold && 'animate-rise')}>
        <h1 className="text-[3.25rem] leading-[0.98] font-extrabold tracking-[-0.038em] text-balance wrap-break-word">
          {t('welcome.title')}
        </h1>
        <p className="mt-4 max-w-[28ch] text-[1.1875rem] leading-[1.4] text-pretty">
          {t('welcome.text')}
        </p>
      </div>
      <div className={cx(isCold && 'animate-rise-late')}>
        <Actions />
      </div>
    </main>
  );
}
