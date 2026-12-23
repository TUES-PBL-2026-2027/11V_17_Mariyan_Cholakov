import type { ReactNode } from 'react';
import { cx } from '@/lib/class-names';
import { BackButton } from './BackButton';
import { Logo } from './Logo';

interface HeaderProps {
  title: string;
  sub?: ReactNode;
  /** A screen reached from another one shows a back button where the logo would be. */
  back?: { href?: string };
  actions?: ReactNode;
  /** Tabs, a segmented control or a scoreboard, flush with the bottom edge. */
  children?: ReactNode;
}

export function Header({ title, sub, back, actions, children }: HeaderProps) {
  return (
    <header
      className={cx(
        'border-b border-line bg-header px-4 pt-[env(safe-area-inset-top)]',
        !children && 'pb-5',
      )}
    >
      <div className="-mr-1.5 -ml-2 flex h-14 items-center gap-1 pt-2">
        {back ? <BackButton href={back.href} /> : <Logo className="ml-2 h-6 w-auto" />}
        <div className="ml-auto flex items-center gap-1">{actions}</div>
      </div>
      <h1 className="mt-0.5 text-title">{title}</h1>
      {sub && <p className="mt-1.5 text-secondary">{sub}</p>}
      {children && <div className="mt-4">{children}</div>}
    </header>
  );
}
