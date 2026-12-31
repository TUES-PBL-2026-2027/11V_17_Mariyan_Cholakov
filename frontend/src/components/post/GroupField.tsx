import { useState } from 'react';
import { Button } from '@/components/Button';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { Field, type FieldControl } from '@/components/Field';
import { Hint } from '@/components/Hint';
import { Icon } from '@/components/Icon';
import { LoadError } from '@/components/LoadError';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { SECTION } from './sections';
import type { useGroupChoice } from './useGroupChoice';

interface GroupFieldProps {
  groups: ReturnType<typeof useGroupChoice>;
  onChange: (groupId: number | null) => void;
  error?: string;
}

type GroupButtonProps = FieldControl & { labelId: string; text: string; onOpen: () => void };

function GroupButton({ labelId, text, onOpen, className, ...control }: GroupButtonProps) {
  const valueId = `${control.id}-value`;
  return (
    <button
      {...control}
      type="button"
      aria-haspopup="dialog"
      aria-labelledby={`${labelId} ${valueId}`}
      onClick={onOpen}
      className={cx(
        className,
        'flex cursor-pointer items-center justify-between gap-3 py-2 text-left transition-colors hover:bg-fill/80 active:bg-fill',
      )}
    >
      <span id={valueId} className="min-w-0 wrap-anywhere">
        {text}
      </span>
      <Icon name="down" size="small" />
    </button>
  );
}

/** For a chosen group that cannot be checked, the other way to get the game posted. */
function NotLoaded({ groups, onChange }: Omit<GroupFieldProps, 'error'>) {
  const { result, retry, isUnchecked } = groups;
  if (!result) {
    return isUnchecked ? (
      <p role="status" className={SECTION}>
        {t('post.loadingGroups')}
      </p>
    ) : null;
  }
  return (
    <div className={SECTION}>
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
  const [isOpen, setOpen] = useState(false);
  const { result, ownId, isForeign } = groups;
  if (!result || 'error' in result) return <NotLoaded groups={groups} onChange={onChange} />;
  const notYours = isForeign && <Hint>{t('post.groupNotYours')}</Hint>;
  if (result.value.length === 0) {
    return notYours ? <div className={SECTION}>{notYours}</div> : null;
  }
  const choices = [
    { value: 0, label: t('post.everyone') },
    ...result.value.map(({ id, name }) => ({ value: id, label: name })),
  ];
  const selected = ownId ?? 0;
  const text = choices.find((choice) => choice.value === selected)?.label ?? t('post.everyone');
  return (
    <div className={SECTION}>
      <Field label={t('post.group')} error={error}>
        {(control, labelId) => (
          <GroupButton {...control} labelId={labelId} text={text} onOpen={() => setOpen(true)} />
        )}
      </Field>
      {notYours}
      <ChoiceSheet
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        title={t('post.group')}
        choices={choices}
        value={selected}
        onChange={(id) => onChange(id || null)}
      />
    </div>
  );
}
