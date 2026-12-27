'use client';

import type { ReactNode } from 'react';
import { useSession } from '@/lib/session';

interface BySessionProps {
  signedOut: ReactNode;
  /** Stands in the server's page for a browser that holds a token. */
  pending: ReactNode;
  signedIn: (token: string) => ReactNode;
}

/** Until the session is known both are there, and CSS shows the one that fits this device. */
export function BySession({ signedOut, pending, signedIn }: BySessionProps) {
  const session = useSession();
  if (session.status === 'signedOut') return signedOut;
  if (session.status === 'signedIn') return signedIn(session.token);
  return (
    <>
      <div className="grid gap-3 session-stored:hidden">{signedOut}</div>
      <div className="hidden gap-3 session-stored:grid">{pending}</div>
    </>
  );
}
