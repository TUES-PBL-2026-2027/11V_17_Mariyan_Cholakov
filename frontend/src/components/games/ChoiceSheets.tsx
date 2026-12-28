import { ChoiceSheet } from '@/components/ChoiceSheet';
import { DATE_CHOICES, DISTANCE_CHOICES, RELIABILITY_CHOICES } from '@/lib/feed-filters';
import { t } from '@/lib/messages';
import type { FilterSheetProps } from './LevelFilterSheet';

export function DateSheet({ filters, onChange, ...sheet }: FilterSheetProps) {
  const choices = [
    { value: null, label: t('filters.anyTime') },
    ...DATE_CHOICES.map((value) => ({ value, label: t(`filters.${value}`) })),
  ];
  return (
    <ChoiceSheet
      {...sheet}
      title={t('filters.date')}
      choices={choices}
      value={filters.date}
      onChange={(date) => onChange({ ...filters, date })}
    />
  );
}

export function DistanceSheet({ filters, onChange, ...sheet }: FilterSheetProps) {
  const choices = [
    { value: null, label: t('filters.anyDistance') },
    ...DISTANCE_CHOICES.map((value) => ({ value, label: t('filters.within', { km: value }) })),
  ];
  return (
    <ChoiceSheet<number | null>
      {...sheet}
      title={t('filters.distance')}
      note={t('filters.distanceNote')}
      choices={choices}
      value={filters.distance}
      onChange={(distance) => onChange({ ...filters, distance })}
    />
  );
}

export function ReliabilitySheet({ filters, onChange, ...sheet }: FilterSheetProps) {
  const choices = [
    { value: null, label: t('filters.anyReliability') },
    ...RELIABILITY_CHOICES.map((value) => ({
      value,
      label: t('filters.atLeast', { percent: value }),
    })),
  ];
  return (
    <ChoiceSheet<number | null>
      {...sheet}
      title={t('filters.reliability')}
      note={t('filters.reliabilityNote')}
      choices={choices}
      value={filters.reliability}
      onChange={(reliability) => onChange({ ...filters, reliability })}
    />
  );
}
