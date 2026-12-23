'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@/lib/messages';
import { Icon } from './Icon';

const CLASSES = 'grid size-11 place-items-center rounded-full';

/** Without a destination it goes back in the browser's history. */
export function BackButton({ href }: { href?: string }) {
  const router = useRouter();

  if (href) {
    return (
      <Link href={href} aria-label={t('header.back')} className={CLASSES}>
        <Icon name="back" />
      </Link>
    );
  }
  return (
    <button type="button" aria-label={t('header.back')} onClick={router.back} className={CLASSES}>
      <Icon name="back" />
    </button>
  );
}
