import { useId, useState } from 'react';
import { Field, type FieldControl } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { instantAt, timeText } from '@/lib/sofia-time';
import { useClosingChoice } from '@/lib/useClosingChoice';
import { partsOfDay } from './slots';

const TIME =
  'relative flex min-h-11 cursor-pointer items-center justify-center rounded-small text-secondary font-[650] tabular-nums ring-1 ring-line-strong ring-inset transition-colors hover:bg-fill/80 has-checked:bg-tint has-checked:text-green has-checked:ring-[1.5px] has-checked:ring-green has-checked:hover:bg-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink';

const PART_LABELS = {
  morning: 'post.morning',
  afternoon: 'post.afternoon',
  evening: 'post.evening',
} as const;

interface TimesProps {
  day: string;
  times: number[];
  value: number;
  onChange: (minutes: number) => void;
}

/** One set of radios under three headings. */
function Times({ day, times, value, onChange }: TimesProps) {
  const name = useId();
  const parts = partsOfDay(times);
  return (
    <div className="grid gap-4">
      {(['morning', 'afternoon', 'evening'] as const)
        .filter((part) => parts[part].length > 0)
        .map((part) => (
          <fieldset key={part} className="min-w-0">
            <legend className="mb-2 text-secondary text-ink-2">{t(PART_LABELS[part])}</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
              {parts[part].map((minutes) => (
                <label key={minutes} className={TIME}>
                  <input
                    type="radio"
                    name={name}
                    checked={minutes === value}
                    onChange={() => onChange(minutes)}
                    className="sr-only"
                  />
                  {timeText(instantAt(day, minutes))}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
    </div>
  );
}

type TimeButtonProps = FieldControl & { labelId: string; text: string; onOpen: () => void };

function TimeButton({ labelId, text, onOpen, className, ...control }: TimeButtonProps) {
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
      <span id={valueId} className="tabular-nums">
        {text}
      </span>
      <Icon name="down" size="small" />
    </button>
  );
}

type TimeFieldProps = TimesProps & { error?: string; errorElsewhere?: string };

/** The chosen time, which opens the others to pick from. */
export function TimeField({ day, times, value, onChange, error, errorElsewhere }: TimeFieldProps) {
  const [isOpen, setOpen] = useState(false);
  const close = () => setOpen(false);
  const choice = useClosingChoice(isOpen, close);
  return (
    <>
      <Field label={t('post.start')} error={error} errorElsewhere={errorElsewhere}>
        {(control, labelId) => (
          <TimeButton
            {...control}
            labelId={labelId}
            text={timeText(instantAt(day, value))}
            onOpen={() => setOpen(true)}
          />
        )}
      </Field>
      <Sheet isOpen={isOpen} onClose={close} title={t('post.start')}>
        <div {...choice}>
          <Times day={day} times={times} value={value} onChange={onChange} />
        </div>
      </Sheet>
    </>
  );
}
