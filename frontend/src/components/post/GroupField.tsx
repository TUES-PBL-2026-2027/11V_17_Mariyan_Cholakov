import { Button } from '@/components/Button';
import { Hint } from '@/components/Hint';
import { LoadError } from '@/components/LoadError';
import { SelectField } from '@/components/SelectField';
import { t } from '@/lib/messages';
import type { useGroupChoice } from './useGroupChoice';

interface GroupFieldProps {
  groups: ReturnType<typeof useGroupChoice>;
  onChange: (groupId: number | null) => void;
  error?: string;
}

/** For a chosen group that cannot be checked, the other way to get the game posted. */
function NotLoaded({ groups, onChange }: Omit<GroupFieldProps, 'error'>) {
  const { result, retry, isUnchecked } = groups;
  if (!result) {
    return isUnchecked ? <p role="status">{t('post.loadingGroups')}</p> : null;
  }
  return (
    <div className="grid gap-3">
      <LoadError error={'error' in result ? result.error : undefined} onRetry={retry} />
      {isUnchecked && (
        <Button variant="secondary" onClick={() => onChange(null)}>
          {t('post.everyoneInstead')}
        </Button>
      )}
    </div>
  );
}

/** Only a player who is in a group has anything to choose here. */
export function GroupField({ groups, onChange, error }: GroupFieldProps) {
  const { result, ownId, isForeign } = groups;
  if (!result || 'error' in result) return <NotLoaded groups={groups} onChange={onChange} />;
  const notYours = isForeign && <Hint>{t('post.groupNotYours')}</Hint>;
  if (result.value.length === 0) return notYours || null;
  return (
    <div className="grid gap-2">
      <SelectField
        label={t('post.group')}
        note={t('field.optional')}
        value={ownId ?? ''}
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
      {notYours}
    </div>
  );
}
