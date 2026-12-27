import Image from 'next/image';
import Link from 'next/link';
import courtLines from '@/assets/court-lines.jpg';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { t } from '@/lib/messages';

function CourtLines() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[30svh] -z-10 h-svh court-lines">
      <Image src={courtLines} alt="" fill sizes="150vh" className="object-cover object-[40%_50%]" />
    </div>
  );
}

// The zero is the logo's ball. The size follows a narrow screen, where large text would not fit.
function Code() {
  const [first, , last] = t('notFound.code');
  return (
    <p
      role="img"
      aria-label={t('notFound.code')}
      className="flex items-center gap-[0.02em] text-[min(9.5rem,34vw)] leading-[0.82] font-[850] tracking-[-0.06em]"
    >
      <span>{first}</span>
      <span aria-hidden="true" className="contents">
        <Logo
          variant="symbol"
          tone="ball"
          className="relative -top-[0.04em] mx-[0.02em] size-[0.78em] shrink-0"
        />
      </span>
      <span>{last}</span>
    </p>
  );
}

function Actions() {
  return (
    <div className="grid gap-1.5 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
      <Button href="/games" size="large" isPinned>
        {t('notFound.back')}
      </Button>
      <p className="flex min-h-10 flex-wrap items-center justify-center gap-x-1 text-secondary text-ink-2">
        {t('notFound.or')}
        <Link href="/" className="px-0.5 py-2.5 font-bold text-green underline underline-offset-3">
          {t('notFound.start')}
        </Link>
      </p>
    </div>
  );
}

export function NotFoundScreen() {
  // The ground is painted here, so the lines have something to be multiplied with.
  return (
    <main className="relative isolate flex flex-1 flex-col overflow-clip bg-ground">
      <CourtLines />
      <div className="px-5 pt-[calc(env(safe-area-inset-top)+14px)]">
        <Logo className="h-[26px] w-auto" />
      </div>
      <div className="flex flex-1 flex-col justify-center px-5 py-6">
        <Code />
        <h1 className="mt-7 text-[2rem] leading-[1.08] font-extrabold tracking-[-0.025em] text-balance">
          {t('notFound.title')}
        </h1>
        <p className="mt-2 max-w-[32ch] text-base text-pretty text-ink-2">{t('notFound.text')}</p>
      </div>
      <Actions />
    </main>
  );
}
