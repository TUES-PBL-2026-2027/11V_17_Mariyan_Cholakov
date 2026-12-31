import { useId, useMemo } from 'react';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Calendar } from './Calendar';
import type { Draft } from './draft';
import { DurationField } from './DurationField';
import { SECTION } from './sections';
import { offeredDays, startTimes, timeOn } from './slots';
import { TimeField } from './TimeField';

interface WhenFieldProps {
  now: Date;
  draft: Draft;
  edit: (change: Partial<Draft>) => void;
  error?: string;
}

export function WhenField({ now, draft, edit, error }: WhenFieldProps) {
  const errorId = useId();
  const days = useMemo(() => offeredDays(now), [now]);
  const { day, start, length } = draft;
  const pickDay = (next: string) => edit({ day: next, start: timeOn(next, start, now) });
  return (
    <>
      <Calendar days={days} value={day} onChange={pickDay} />
      <div className={SECTION}>
        <div className="grid grid-cols-2 gap-3">
          <TimeField
            day={day}
            times={startTimes(day, now)}
            value={start}
            onChange={(next) => edit({ start: next })}
            errorElsewhere={error ? errorId : undefined}
          />
          <DurationField value={length} onChange={(next) => edit({ length: next })} />
        </div>
        {error && <ErrorMessage id={errorId}>{error}</ErrorMessage>}
      </div>
    </>
  );
}
