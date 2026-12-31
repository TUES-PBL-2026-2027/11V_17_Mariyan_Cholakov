import { Button } from '@/components/Button';
import { Sentence } from '@/components/Sentence';
import { t } from '@/lib/messages';

/** Why this game can't be had, and the way to one that can. */
export function FindAnother({ reason }: { reason?: string }) {
  return (
    <>
      {reason && <Sentence>{reason}</Sentence>}
      <Button href="/games" size="large" isPinned>
        {t('share.findAnother')}
      </Button>
    </>
  );
}
