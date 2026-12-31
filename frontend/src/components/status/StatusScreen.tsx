import Image from 'next/image';
import type { ReactNode } from 'react';
import courtLines from '@/assets/court-lines.jpg';
import { Logo } from '@/components/Logo';
import { cx } from '@/lib/class-names';

function CourtLines() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[30svh] -z-10 h-svh court-lines">
      {/* One file at one address, which the offline worker can keep. */}
      <Image src={courtLines} alt="" fill unoptimized className="object-cover object-[40%_50%]" />
    </div>
  );
}

interface StatusScreenProps {
  /** The large sign above the title. */
  mark: ReactNode;
  title: string;
  text: string;
  actions: ReactNode;
  /** A tab bar below already keeps clear of the home indicator. */
  hasTabBar?: boolean;
}

/** A whole screen that says why there is nothing else on it, and what to do. */
export function StatusScreen({ mark, title, text, actions, hasTabBar }: StatusScreenProps) {
  // The ground is painted here, so the lines have something to be multiplied with.
  return (
    <main className="relative isolate flex flex-1 flex-col overflow-clip bg-ground">
      <CourtLines />
      <div className="px-5 pt-[calc(env(safe-area-inset-top)+14px)]">
        <Logo className="h-[26px] w-auto" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-6">
        {mark}
        <h1 className="mt-7 text-[2rem] leading-[1.08] font-extrabold tracking-[-0.025em] text-balance wrap-break-word">
          {title}
        </h1>
        <p className="mt-2 max-w-[32ch] text-base text-pretty wrap-break-word text-ink-2">{text}</p>
      </div>
      <div
        className={cx(
          'grid gap-1.5 px-4 pt-4',
          hasTabBar ? 'pb-4' : 'pb-[calc(env(safe-area-inset-bottom)+16px)]',
        )}
      >
        {actions}
      </div>
    </main>
  );
}
