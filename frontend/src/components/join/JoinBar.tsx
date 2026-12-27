'use client';

import { Button } from '@/components/Button';
import { PinnedBar } from '@/components/PinnedBar';
import { BySession } from '@/components/share/BySession';
import { SignUpOffer } from '@/components/share/SignUpOffer';
import { t } from '@/lib/messages';
import { SignedInJoin } from './SignedInJoin';

function WaitingButton() {
  return (
    <Button size="large" isPinned isPending>
      {t('join.submit')}
    </Button>
  );
}

export function JoinBar({ code }: { code: string }) {
  return (
    <PinnedBar>
      <BySession
        signedOut={<SignUpOffer next={`/j/${code}`} label={t('join.submit')} />}
        pending={<WaitingButton />}
        // The key forgets one player's answer when another tab signs in as someone else.
        signedIn={(token) => <SignedInJoin key={token} code={code} />}
      />
    </PinnedBar>
  );
}
