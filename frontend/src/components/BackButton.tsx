'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { Icon } from './Icon';

const CLASSES = 'grid size-11 place-items-center rounded-full';

/** Without a destination it goes back in the browser's history. */
export function BackButton({ href, className }: { href?: string; className?: string }) {
  const router = useRouter();
  const classes = cx(CLASSES, className);

  if (href) {
    return (
      <Link href={href} aria-label={t('header.back')} className={classes}>
        <Icon name="back" />
      </Link>
    );
  }
  return (
    <button type="button" aria-label={t('header.back')} onClick={router.back} className={classes}>
      <Icon name="back" />
    </button>
  );
}
