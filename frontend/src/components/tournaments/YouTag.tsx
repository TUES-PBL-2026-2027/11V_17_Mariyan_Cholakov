import { t } from '@/lib/messages';

/** Marks the viewer wherever they stand in a tournament. */
export function YouTag() {
  return (
    <span className="rounded-tag bg-accent px-1.5 text-label text-on-accent uppercase">
      {t('game.you')}
    </span>
  );
}
