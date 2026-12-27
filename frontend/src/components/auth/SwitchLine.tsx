import Link from 'next/link';
import { cx } from '@/lib/class-names';

interface SwitchLineProps {
  text: string;
  linkText: string;
  href: string;
  isCentered?: boolean;
}

/** The way from one sign-in form to the other. */
export function SwitchLine({ text, linkText, href, isCentered }: SwitchLineProps) {
  return (
    <p
      className={cx(
        'flex flex-wrap items-center gap-x-1.5 text-secondary text-ink-2',
        isCentered ? 'justify-center' : 'mb-3',
      )}
    >
      {text}
      <Link
        href={href}
        className="inline-flex min-h-11 items-center font-bold text-green underline underline-offset-3"
      >
        {linkText}
      </Link>
    </p>
  );
}
