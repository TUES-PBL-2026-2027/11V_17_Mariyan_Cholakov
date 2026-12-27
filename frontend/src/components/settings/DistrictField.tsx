import { LoadError } from '@/components/LoadError';
import { SelectField } from '@/components/SelectField';
import { listDistricts, type Profile } from '@/lib/api';
import { t } from '@/lib/messages';
import { sortByName } from '@/lib/sort-by-name';
import { useLoad } from '@/lib/useLoad';

interface DistrictFieldProps {
  /** Its district is shown until the list arrives. */
  profile: Profile;
  value: number;
  onChange: (districtId: number) => void;
  error?: string;
}

export function DistrictField({ profile, value, onChange, error }: DistrictFieldProps) {
  const { result, retry } = useLoad(listDistricts);
  const current = { id: profile.districtId, name: profile.districtName };
  const districts = result && 'value' in result ? sortByName(result.value) : [current];
  return (
    <div className="grid gap-3">
      <SelectField
        label={t('settings.district')}
        note={t('settings.districtNote')}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        error={error}
      >
        {districts.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </SelectField>
      {result && 'error' in result && <LoadError error={result.error} onRetry={retry} />}
    </div>
  );
}
