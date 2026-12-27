import { useId } from 'react';
import { RadioRow } from '@/components/RadioRow';
import { Sheet } from '@/components/Sheet';
import { DATE_CHOICES, DISTANCE_CHOICES, RELIABILITY_CHOICES } from '@/lib/feed-filters';
import { t } from '@/lib/messages';
import { useClosingChoice } from '@/lib/useClosingChoice';
import type { FilterSheetProps } from './LevelFilterSheet';

interface Choice<Value> {
  value: Value;
  label: string;
}

interface ChoiceSheetProps<Value> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  note?: string;
  choices: Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

function ChoiceSheet<Value extends string | number | null>(props: ChoiceSheetProps<Value>) {
  const { isOpen, onClose, title, note, choices, value, onChange } = props;
  const name = useId();
  const choice = useClosingChoice(isOpen, onClose);
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={title}>
      {note && <p className="-mt-2 mb-2 text-secondary text-ink-2">{note}</p>}
      <div {...choice}>
        <fieldset className="min-w-0">
          <legend className="sr-only">{title}</legend>
          {choices.map((one) => (
            <RadioRow
              key={one.label}
              name={name}
              isChecked={one.value === value}
              onChange={() => onChange(one.value)}
            >
              {one.label}
            </RadioRow>
          ))}
        </fieldset>
      </div>
    </Sheet>
  );
}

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
