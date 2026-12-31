import { useState } from 'react';
import { Button } from '@/components/Button';
import type { Levels } from '@/components/level-range/range';
import { RangeSlider } from '@/components/level-range/RangeSlider';
import { Sheet } from '@/components/Sheet';
import { NO_FILTERS, type FeedFilters } from '@/lib/feed-filters';
import { t } from '@/lib/messages';
import { levelRange } from './game-text';

export interface FilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FeedFilters;
  onChange: (filters: FeedFilters) => void;
}

// The two levels are written to the address together: it lags behind, and one could undo the other.
function useLevelDraft({ filters, onChange, onClose }: Omit<FilterSheetProps, 'isOpen'>) {
  const [draft, setDraft] = useState<Levels | null>(null);
  const apply = () => {
    if (draft) onChange({ ...filters, ...draft });
    setDraft(null);
    onClose();
  };
  return { levels: draft ?? filters, setDraft, apply };
}

export function LevelFilterSheet({ isOpen, ...props }: FilterSheetProps) {
  const { onClose } = props;
  const { levels, setDraft, apply } = useLevelDraft(props);
  const clear = () => {
    const { levelMin, levelMax } = NO_FILTERS;
    setDraft({ levelMin, levelMax });
    onClose();
  };
  return (
    <Sheet isOpen={isOpen} onClose={apply} title={t('filters.level')}>
      <p className="-mt-2 mb-3 text-secondary text-ink-2 tabular-nums">
        {levelRange(levels.levelMin, levels.levelMax)}
      </p>
      <RangeSlider levels={levels} onChange={setDraft} />
      <div className="mt-7 grid gap-2.5">
        <Button size="large" isPinned onClick={onClose}>
          {t('filters.done')}
        </Button>
        <Button size="large" isPinned variant="secondary" onClick={clear}>
          {t('filters.anyLevel')}
        </Button>
      </div>
    </Sheet>
  );
}
