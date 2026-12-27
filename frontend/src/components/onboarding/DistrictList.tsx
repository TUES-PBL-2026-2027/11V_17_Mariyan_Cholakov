import { LoadError } from '@/components/LoadError';
import { Radio } from '@/components/Radio';
import type { DistrictSummary } from '@/lib/api';
import { t } from '@/lib/messages';
import type { Loaded } from '@/lib/useLoad';

const BULGARIAN = new Intl.Collator('bg');

interface DistrictListProps {
  districts: Loaded<DistrictSummary[]>;
  onRetry: () => void;
  value: number | null;
  onChange: (districtId: number) => void;
}

type OptionsProps = Pick<DistrictListProps, 'value' | 'onChange'> & { list: DistrictSummary[] };

function Options({ list, value, onChange }: OptionsProps) {
  const sorted = [...list].sort((a, b) => BULGARIAN.compare(a.name, b.name));
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{t('district.legend')}</legend>
      {sorted.map(({ id, name }) => (
        <label
          key={id}
          className="flex min-h-13 scroll-mb-24 cursor-pointer items-center justify-between gap-3 border-b border-line py-2 wrap-anywhere last:border-b-0"
        >
          {name}
          <Radio name="district" checked={id === value} onChange={() => onChange(id)} />
        </label>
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
