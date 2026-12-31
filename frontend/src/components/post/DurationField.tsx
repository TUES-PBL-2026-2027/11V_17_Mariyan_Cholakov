import { useState } from 'react';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { Field, type FieldControl } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { GAME_LENGTHS } from './slots';

const LENGTH_LABELS = {
  60: 'post.oneHour',
  120: 'post.twoHours',
  180: 'post.threeHours',
} as const;

type DurationButtonProps = FieldControl & { labelId: string; text: string; onOpen: () => void };

function DurationButton({ labelId, text, onOpen, className, ...control }: DurationButtonProps) {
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
        'flex cursor-pointer items-center justify-between gap-2 py-2 text-left transition-colors hover:bg-fill/80 active:bg-fill',
      )}
    >
      <span id={valueId} className="min-w-0 tabular-nums wrap-anywhere">
        {text}
      </span>
      <Icon name="down" size="small" />
    </button>
  );
}

interface DurationFieldProps {
  value: number;
  onChange: (minutes: number) => void;
}

/** The chosen game duration, which opens the sheet of options to pick from. */
export function DurationField({ value, onChange }: DurationFieldProps) {
  const [isOpen, setOpen] = useState(false);
  const choices = GAME_LENGTHS.map((minutes) => ({
    value: minutes,
    label: t(LENGTH_LABELS[minutes]),
  }));
  const text = choices.find((choice) => choice.value === value)?.label ?? t(LENGTH_LABELS[60]);
  return (
    <>
      <Field label={t('post.duration')}>
        {(control, labelId) => (
          <DurationButton {...control} labelId={labelId} text={text} onOpen={() => setOpen(true)} />
        )}
      </Field>
      <ChoiceSheet
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        title={t('post.duration')}
        choices={choices}
        value={value}
        onChange={onChange}
      />
    </>
  );
}
