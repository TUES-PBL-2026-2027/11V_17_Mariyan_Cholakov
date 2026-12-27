import { Button } from '@/components/Button';
import { PinnedBar } from '@/components/PinnedBar';
import { t } from '@/lib/messages';
import { useTapGuard } from '@/lib/useTapGuard';

/** `hasChanged` says these appeared while the screen was open, maybe under a finger. */
export function AfterBar({ hasChanged }: { hasChanged: boolean }) {
  const isGuarded = useTapGuard(hasChanged);
  return (
    <PinnedBar>
      <div className="grid gap-2" inert={isGuarded}>
        <Button href="/games/new" size="large" isPinned>
          {t('match.rematch')}
        </Button>
        <Button href="/games" size="large" variant="secondary" isPinned>
          {t('match.findGame')}
        </Button>
      </div>
    </PinnedBar>
  );
}
