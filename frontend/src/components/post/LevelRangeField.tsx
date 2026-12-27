import { useId } from 'react';
import { levelRange } from '@/components/games/game-text';
import { t } from '@/lib/messages';
import type { Levels } from './range';
import { RangeSlider } from './RangeSlider';

interface LevelRangeFieldProps {
  levels: Levels;
  onChange: (levels: Levels) => void;
}

export function LevelRangeField({ levels, onChange }: LevelRangeFieldProps) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span id={labelId} className="text-secondary font-[650]">
          {t('post.level')}
        </span>
        <span className="text-secondary text-ink-2 tabular-nums">
          {levelRange(levels.levelMin, levels.levelMax)}
        </span>
      </div>
      <p className="text-secondary text-ink-2">{t('post.levelHint')}</p>
      <RangeSlider levels={levels} onChange={onChange} />
    </div>
  );
}
