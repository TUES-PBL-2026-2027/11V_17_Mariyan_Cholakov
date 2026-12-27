'use client';

import { Button } from '@/components/Button';
import { t } from '@/lib/messages';
import { sessionStore } from '@/lib/session';

export function SignOutButton() {
  return (
    <Button variant="secondary" onClick={sessionStore.clear}>
      {t('games.signOut')}
    </Button>
  );
}
