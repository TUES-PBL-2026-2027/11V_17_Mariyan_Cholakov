import { useState } from 'react';
import { Button } from '@/components/Button';
import { SelectField } from '@/components/SelectField';
import { Sheet } from '@/components/Sheet';
import { NO_FILTERS, type FeedFilters } from '@/lib/feed-filters';
import { NTRP_LEVELS, NTRP_MIN } from '@/lib/limits';
import { t } from '@/lib/messages';

export interface FilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FeedFilters;
  onChange: (filters: FeedFilters) => void;
}

interface LevelSelectProps {
  label: string;
  value: number;
  lowest: number;
  onChange: (level: number) => void;
}

function LevelSelect({ label, value, lowest, onChange }: LevelSelectProps) {
  return (
    <SelectField
      label={label}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    >
      {NTRP_LEVELS.filter((level) => level >= lowest).map((level) => (
        <option key={level} value={level}>
          {level.toFixed(1)}
        </option>
      ))}
    </SelectField>
  );
}

type Levels = Pick<FeedFilters, 'levelMin' | 'levelMax'>;

function LevelSelects({ levels, onPick }: { levels: Levels; onPick: (levels: Levels) => void }) {
  const { levelMin, levelMax } = levels;
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-3">
      <LevelSelect
        label={t('filters.from')}
        value={levelMin}
        lowest={NTRP_MIN}
        onChange={(from) => onPick({ levelMin: from, levelMax: Math.max(from, levelMax) })}
      />
      <LevelSelect
        label={t('filters.to')}
        value={levelMax}
        lowest={levelMin}
        onChange={(to) => onPick({ levelMin, levelMax: to })}
      />
    </div>
  );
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
      <LevelSelects levels={levels} onPick={setDraft} />
      <div className="mt-5 grid gap-3">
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
