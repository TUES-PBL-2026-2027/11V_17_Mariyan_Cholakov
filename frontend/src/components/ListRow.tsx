import Link from 'next/link';
import type { ReactNode } from 'react';

interface ListRowProps {
  leading?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
  /** A line under the whole row, outside the link. */
  note?: ReactNode;
  href?: string;
  /** For a row that opens a dialog. */
  onClick?: () => void;
}

/** The row's text, made into the control that covers the row when there is one. */
function RowText({ href, onClick, title, meta }: ListRowProps) {
  const text = (
    <>
      <span className="block text-row">{title}</span>
      {meta && <span className="mt-[3px] block text-secondary text-ink-2">{meta}</span>}
    </>
  );
  const cover = 'block after:absolute after:inset-0';
  if (href) {
    return (
      <Link href={href} className={cover}>
        {text}
      </Link>
    );
  }
  if (!onClick) return text;
  return (
    <button type="button" aria-haspopup="dialog" onClick={onClick} className={`${cover} text-left`}>
      {text}
    </button>
  );
}

/*
 * With an href the link covers the whole row from underneath instead of wrapping it, so a button
 * in the trailing slot stays its own control and nothing interactive is nested. The row is isolated
 * so that the button's z-index can't lift it over the tab bar.
 */
export function ListRow(props: ListRowProps) {
  const { leading, trailing, note, href, onClick } = props;
  const isInteractive = Boolean(href || onClick);
  return (
    <li
      className={
        isInteractive
          ? 'group relative isolate flex flex-wrap items-stretch gap-x-3.5 pl-4 transition-colors hover:bg-fill/60 active:bg-fill'
          : 'group relative isolate flex flex-wrap items-stretch gap-x-3.5 pl-4'
      }
    >
      {/* At large text sizes the row is too narrow for both, and what leads it goes above. */}
      {leading && <div className="flex items-center py-3.5">{leading}</div>}
      <div className="flex min-w-0 flex-[1_1_10rem] flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-line py-3.5 pr-4 group-last:border-b-0">
        {/* A trailing button moves under the text rather than squeeze it at large text sizes. */}
        <div className="min-w-0 flex-[1_1_6rem] wrap-anywhere">
          <RowText {...props} />
        </div>
        {trailing && (
          <div className="ml-auto shrink-0 text-right [&_:is(a,button)]:relative [&_:is(a,button)]:z-10">
            {trailing}
          </div>
        )}
        {note && <div className="basis-full">{note}</div>}
      </div>
    </li>
  );
}
