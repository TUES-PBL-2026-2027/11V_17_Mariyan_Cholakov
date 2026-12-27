import { LoadError } from '@/components/LoadError';
import { RadioRow } from '@/components/RadioRow';
import type { DistrictSummary } from '@/lib/api';
import { t } from '@/lib/messages';
import { sortByName } from '@/lib/sort-by-name';
import type { Loaded } from '@/lib/useLoad';

interface DistrictListProps {
  districts: Loaded<DistrictSummary[]>;
  onRetry: () => void;
  value: number | null;
  onChange: (districtId: number) => void;
}

type OptionsProps = Pick<DistrictListProps, 'value' | 'onChange'> & { list: DistrictSummary[] };

function Options({ list, value, onChange }: OptionsProps) {
  const sorted = sortByName(list);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{t('district.legend')}</legend>
      {sorted.map(({ id, name }) => (
        <RadioRow key={id} name="district" isChecked={id === value} onChange={() => onChange(id)}>
          {name}
        </RadioRow>
      ))}
    </fieldset>
  );
}

export function DistrictList({ districts, onRetry, value, onChange }: DistrictListProps) {
  if (!districts) {
    return (
      <p role="status" className="text-secondary text-ink-2">
        {t('district.loading')}
      </p>
    );
  }
  if ('error' in districts) return <LoadError error={districts.error} onRetry={onRetry} />;
  return <Options list={districts.value} value={value} onChange={onChange} />;
}
