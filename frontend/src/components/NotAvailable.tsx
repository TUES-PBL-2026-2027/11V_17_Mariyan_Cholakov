import type { ReactNode } from 'react';
import { backTarget } from '@/lib/back-target';
import { EmptyState } from './EmptyState';
import { Header } from './Header';

interface NotAvailableProps {
  header: string;
  title: string;
  text?: string;
  /** The way to somewhere that can be had. */
  action: ReactNode;
  /** Where Back leads a player who opened the address directly. */
  backTo?: string;
}

/** For something the address names and this player cannot see. */
export function NotAvailable({ header, title, text, action, backTo }: NotAvailableProps) {
  return (
    <>
      <Header title={header} back={backTarget(backTo)} />
      <main>
        <EmptyState title={title} text={text} action={action} />
      </main>
    </>
  );
}
