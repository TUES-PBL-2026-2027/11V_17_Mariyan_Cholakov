'use client';

import { PinnedBar } from '@/components/PinnedBar';
import type { GameFormat } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { ShareState } from '@/lib/share-state';
import { OpeningGame } from './OpeningGame';
import { SignedInBar } from './SignedInBar';
import { SignedOutOffer } from './SignedOutOffer';

interface ShareBarProps {
  code: string;
  format: GameFormat;
  state: ShareState;
}

/** Until the session is known both are there, and CSS shows the one that fits this device. */
function BeforeSession(props: ShareBarProps) {
  return (
    <>
      <div className="grid gap-3 session-stored:hidden">
        <SignedOutOffer {...props} />
      </div>
      <div className="hidden gap-3 session-stored:grid">
        <OpeningGame />
      </div>
    </>
  );
}

function BarContent(props: ShareBarProps) {
  const session = useSession();
  if (session.status === 'unknown') return <BeforeSession {...props} />;
  if (session.status === 'signedOut') return <SignedOutOffer {...props} />;
  // The key asks again when another tab signs in as someone else.
  return <SignedInBar key={session.token} code={props.code} />;
}

export function ShareBar(props: ShareBarProps) {
  return (
    <PinnedBar>
      <BarContent {...props} />
    </PinnedBar>
  );
}
