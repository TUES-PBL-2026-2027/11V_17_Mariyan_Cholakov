import { LoadError } from '@/components/LoadError';
import { SelectField } from '@/components/SelectField';
import { listMyGroups } from '@/lib/api';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';

interface GroupFieldProps {
  value: number | null;
  onChange: (groupId: number | null) => void;
  error?: string;
}

/** Only a player who is in a group has anything to choose here. */
export function GroupField({ value, onChange, error }: GroupFieldProps) {
  const { result, retry } = useLoad(listMyGroups);
  if (!result) return null;
  if ('error' in result) return <LoadError error={result.error} onRetry={retry} />;
  if (result.value.length === 0) return null;
  return (
    <SelectField
      label={t('post.group')}
      note={t('field.optional')}
      value={value ?? ''}
      onChange={(event) => onChange(Number(event.target.value) || null)}
      error={error}
    >
      <option value="">{t('post.everyone')}</option>
      {result.value.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </SelectField>
  );
}
