import { useState, type Ref } from 'react';
import { Chip } from '@/components/Chip';
import { hasLevelFilter, type FeedFilters } from '@/lib/feed-filters';
import { t } from '@/lib/messages';
import { DateSheet, DistanceSheet, ReliabilitySheet } from './ChoiceSheets';
import { levelRange } from './game-text';
import { LevelFilterSheet } from './LevelFilterSheet';

type SheetName = 'level' | 'date' | 'distance' | 'reliability';

interface FilterBarProps {
  ref: Ref<HTMLDivElement>;
  filters: FeedFilters;
  onChange: (filters: FeedFilters) => void;
}

interface FilterChipProps {
  /** Said before the choice, which alone does not tell what it filters. */
  name: string;
  choice: string | null;
  unset: string;
  isOpen: boolean;
  onOpen: () => void;
}

function FilterChip({ name, choice, unset, isOpen, onOpen }: FilterChipProps) {
  return (
    <Chip isExpanded={isOpen} isOn={choice !== null} onClick={onOpen} hasChevron>
      {choice === null ? (
        unset
      ) : (
        <>
          <span className="sr-only">{name}: </span>
          {choice}
        </>
      )}
    </Chip>
  );
}

function chipsFor(filters: FeedFilters) {
  const { levelMin, levelMax, date, distance, reliability } = filters;
  const level = hasLevelFilter(filters) ? levelRange(levelMin, levelMax) : null;
  const atLeast = reliability ? t('filters.atLeast', { percent: reliability }) : null;
  const within = distance ? t('filters.within', { km: distance }) : null;
  return [
    { sheet: 'level', name: t('filters.level'), unset: t('filters.level'), choice: level },
    {
      sheet: 'date',
      name: t('filters.date'),
      unset: t('filters.anyTime'),
      choice: date && t(`filters.${date}`),
    },
    {
      sheet: 'distance',
      name: t('filters.distance'),
      unset: t('filters.distance'),
      choice: within,
    },
    {
      sheet: 'reliability',
      name: t('filters.reliability'),
      unset: t('filters.reliability'),
      choice: atLeast,
    },
  ] as const;
}

export function FilterBar({ ref, filters, onChange }: FilterBarProps) {
  const [open, setOpen] = useState<SheetName | null>(null);
  const sheet = (name: SheetName) => ({
    isOpen: open === name,
    onClose: () => setOpen(null),
    filters,
    onChange,
  });
  return (
    <>
      <div ref={ref} className="flex gap-2.5 overflow-x-auto px-4 pt-4 pb-1.5">
        {chipsFor(filters).map(({ sheet: name, ...chip }) => (
          <FilterChip key={name} {...chip} isOpen={open === name} onOpen={() => setOpen(name)} />
        ))}
      </div>
      <LevelFilterSheet {...sheet('level')} />
      <DateSheet {...sheet('date')} />
      <DistanceSheet {...sheet('distance')} />
      <ReliabilitySheet {...sheet('reliability')} />
    </>
  );
}
