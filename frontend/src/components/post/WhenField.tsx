import { useMemo } from 'react';
import { SelectField } from '@/components/SelectField';
import { t } from '@/lib/messages';
import { instantAt, timeText } from '@/lib/sofia-time';
import { DayStrip } from './DayStrip';
import type { Draft } from './draft';
import { GAME_LENGTHS, offeredDays, startTimes, timeOn } from './slots';

interface WhenFieldProps {
  now: Date;
  draft: Draft;
  edit: (change: Partial<Draft>) => void;
  error?: string;
}

interface TimeSelectProps {
  label: string;
  value: number;
  options: { value: number; text: string }[];
  onChange: (value: number) => void;
  error?: string;
}

function TimeSelect({ label, value, options, onChange, error }: TimeSelectProps) {
  return (
    <SelectField
      label={label}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      error={error}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.text}
        </option>
      ))}
    </SelectField>
  );
}

function TimeSelects({ now, draft, edit, error }: WhenFieldProps) {
  const { day, start, length } = draft;
  const option = (value: number, minutes: number) => ({
    value,
    text: timeText(instantAt(day, minutes)),
  });
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] items-start gap-3">
      <TimeSelect
        label={t('post.from')}
        value={start}
        options={startTimes(day, now).map((minutes) => option(minutes, minutes))}
        onChange={(next) => edit({ start: next })}
        error={error}
      />
      <TimeSelect
        label={t('post.to')}
        value={length}
        options={GAME_LENGTHS.map((minutes) => option(minutes, start + minutes))}
        onChange={(next) => edit({ length: next })}
      />
    </div>
  );
}

export function WhenField(props: WhenFieldProps) {
  const { now, draft, edit } = props;
  const days = useMemo(() => offeredDays(now), [now]);
  const pickDay = (day: string) => edit({ day, start: timeOn(day, draft.start, now) });
  return (
    <div className="grid min-w-0 gap-1">
      <DayStrip days={days} value={draft.day} onChange={pickDay} />
      <TimeSelects {...props} />
    </div>
  );
}
