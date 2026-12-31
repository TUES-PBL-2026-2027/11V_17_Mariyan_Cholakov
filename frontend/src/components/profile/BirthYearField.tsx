import { SelectField } from '@/components/SelectField';
import { t } from '@/lib/messages';

// The range the backend accepts.
const OLDEST_BIRTH_YEAR = 1930;
const NEWEST_BIRTH_YEAR = 2020;
const YEARS = Array.from(
  { length: NEWEST_BIRTH_YEAR - OLDEST_BIRTH_YEAR + 1 },
  (_, index) => NEWEST_BIRTH_YEAR - index,
);

interface BirthYearFieldProps {
  value: number | null;
  onChange: (year: number) => void;
  error?: string;
}

export function BirthYearField({ value, onChange, error }: BirthYearFieldProps) {
  return (
    <div className="min-w-0 tabular-nums">
      <SelectField
        label={t('birthYear.label')}
        name="birthYear"
        autoComplete="bday-year"
        value={value ?? ''}
        onChange={(event) => onChange(Number(event.target.value))}
        error={error}
      >
        <option value="" disabled>
          {t('birthYear.choose')}
        </option>
        {YEARS.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
