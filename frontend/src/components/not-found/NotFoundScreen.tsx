import Link from 'next/link';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { StatusScreen } from '@/components/status/StatusScreen';
import { t } from '@/lib/messages';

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
    <>
      <Button href="/games" size="large" isPinned>
        {t('notFound.back')}
      </Button>
      <p className="flex min-h-10 flex-wrap items-center justify-center gap-x-1 text-secondary text-ink-2">
        {t('notFound.or')}
        <Link href="/" className="px-0.5 py-2.5 font-bold text-green underline underline-offset-3">
          {t('notFound.start')}
        </Link>
      </p>
    </>
  );
}

export function NotFoundScreen() {
  return (
    <StatusScreen
      mark={<Code />}
      title={t('notFound.title')}
      text={t('notFound.text')}
      actions={<Actions />}
    />
  );
}
