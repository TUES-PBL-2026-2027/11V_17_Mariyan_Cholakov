import Link from 'next/link';
import type { ReactNode } from 'react';

interface ListRowProps {
  leading?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
  href?: string;
}

/*
 * With an href the link covers the whole row from underneath instead of wrapping it, so a button
 * in the trailing slot stays its own control and nothing interactive is nested. The row is isolated
 * so that the button's z-index can't lift it over the tab bar.
 */
export function ListRow({ leading, title, meta, trailing, href }: ListRowProps) {
  const text = (
    <>
      <span className="block text-row">{title}</span>
      {meta && <span className="mt-[3px] block text-secondary text-ink-2">{meta}</span>}
    </>
  );
  return (
    <li className="group relative isolate flex items-stretch gap-3.5 pl-4">
      {leading && <div className="flex items-center">{leading}</div>}
      <div className="flex min-w-0 flex-1 items-center gap-3.5 border-b border-line py-[18px] pr-4 group-last:border-b-0">
        <div className="min-w-0 flex-1">
          {href ? (
            <Link href={href} className="block after:absolute after:inset-0">
              {text}
            </Link>
          ) : (
            text
          )}
        </div>
        {trailing && (
          <div className="shrink-0 text-right [&_:is(a,button)]:relative [&_:is(a,button)]:z-10">
            {trailing}
          </div>
        )}
      </div>
    </li>
  );
}
