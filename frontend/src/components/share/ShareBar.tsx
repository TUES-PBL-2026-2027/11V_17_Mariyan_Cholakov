'use client';

import { PinnedBar } from '@/components/PinnedBar';
import type { GameFormat } from '@/lib/api';
import type { ShareState } from '@/lib/share-state';
import { BySession } from './BySession';
import { OpeningGame } from './OpeningGame';
import { SignedInBar } from './SignedInBar';
import { SignedOutOffer } from './SignedOutOffer';

interface ShareBarProps {
  code: string;
  format: GameFormat;
  state: ShareState;
}

export function ShareBar(props: ShareBarProps) {
  return (
    <PinnedBar>
      <BySession
        signedOut={<SignedOutOffer {...props} />}
        pending={<OpeningGame />}
        // The key asks again when another tab signs in as someone else.
        signedIn={(token) => <SignedInBar key={token} code={props.code} />}
      />
    </PinnedBar>
  );
}
