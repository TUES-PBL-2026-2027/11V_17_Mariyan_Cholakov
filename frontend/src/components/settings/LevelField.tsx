import { useState } from 'react';
import { Field, type FieldControl } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { cx } from '@/lib/class-names';
import { levelName } from '@/lib/level';
import { t } from '@/lib/messages';
import { LevelSheet } from './LevelSheet';

interface LevelFieldProps {
  value: number;
  onChange: (ntrp: number) => void;
  error?: string;
}

type LevelButtonProps = FieldControl & { labelId: string; value: number; onOpen: () => void };

function LevelButton({ labelId, value, onOpen, className, ...control }: LevelButtonProps) {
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
        'flex cursor-pointer items-center justify-between gap-3 text-left transition-colors hover:bg-fill/80 active:bg-fill',
      )}
    >
      <span id={valueId} className="min-w-0 wrap-anywhere">
        {levelName(value)}
      </span>
      <Icon name="chevron" size="small" />
    </button>
  );
}

/** Looks like the fields around it, and opens the levels to pick from. */
export function LevelField({ value, onChange, error }: LevelFieldProps) {
  const [isOpen, setOpen] = useState(false);
  const open = () => setOpen(true);
  return (
    <>
      <Field label={t('settings.level')} error={error}>
        {(control, labelId) => (
          <LevelButton {...control} labelId={labelId} value={value} onOpen={open} />
        )}
      </Field>
      <LevelSheet
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        value={value}
        onChange={onChange}
      />
    </>
  );
}
