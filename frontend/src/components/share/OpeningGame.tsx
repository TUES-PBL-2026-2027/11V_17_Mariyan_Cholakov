import { Button } from '@/components/Button';
import { t } from '@/lib/messages';

/** Stands in the bar while a signed-in player's game is looked up. */
export function OpeningGame() {
  return (
    <Button size="large" isPinned isPending>
      {t('share.opening')}
    </Button>
  );
}
