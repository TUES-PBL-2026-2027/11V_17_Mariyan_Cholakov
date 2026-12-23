import Link from 'next/link';

interface SwitchLineProps {
  text: string;
  linkText: string;
  href: string;
}

/** The way from one sign-in form to the other. */
export function SwitchLine({ text, linkText, href }: SwitchLineProps) {
  return (
    <p className="mb-3 flex items-center gap-1.5 text-secondary text-ink-2">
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
