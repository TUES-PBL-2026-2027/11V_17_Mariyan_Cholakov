import Link from 'next/link';
import type { ReactNode } from 'react';

interface PlayerLinkProps {
  id: number;
  /** The reader's own name leads nowhere: their page is the Me tab. */
  isOwn: boolean;
  children: ReactNode;
}

/** A player's name as the link to their page, covering the whole of a `relative` row. */
export function PlayerLink({ id, isOwn, children }: PlayerLinkProps) {
  if (isOwn) return children;
  return (
    <Link href={`/players/${id}`} className="min-w-0 after:absolute after:inset-0">
      {children}
    </Link>
  );
}
