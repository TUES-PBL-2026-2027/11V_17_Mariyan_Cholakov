import { shortLevelRange } from '@/lib/level';
import { t } from '@/lib/messages';

/** A game's level in words, which say what they are by themselves only to the eye. */
export function LevelWords({ min, max }: { min: number; max: number }) {
  return (
    <>
      <span className="sr-only">{t('game.levelTag')}: </span>
      {shortLevelRange(min, max)}
    </>
  );
}
