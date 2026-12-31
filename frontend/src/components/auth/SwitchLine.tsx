import Link from 'next/link';

interface SwitchLineProps {
  text: string;
  linkText: string;
  href: string;
}

/** The way from one sign-in form to the other. */
export function SwitchLine({ text, linkText, href }: SwitchLineProps) {
  return (
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-1.5 text-secondary text-ink-2">
      {text}
      <Link
        href={href}
        className="inline-flex min-h-11 items-center font-semibold text-green transition-opacity hover:underline hover:opacity-85"
      >
        {linkText}
      </Link>
    </p>
  );
}
