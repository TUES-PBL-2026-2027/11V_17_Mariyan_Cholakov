import { useId, useState } from 'react';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/messages';
import { dateText, monthText, shortWeekday } from '@/lib/sofia-time';
import { monthAfter, monthBefore, monthDays, monthOf, weekColumn } from './slots';

// A Monday to Sunday of any week, to name the columns by.
const WEEK = monthDays('2024-01').slice(0, 7);

const ARROW =
  'grid size-[44px] cursor-pointer place-items-center rounded-small text-green transition-colors hover:bg-fill active:bg-fill/80 aria-disabled:cursor-default aria-disabled:text-line-strong aria-disabled:hover:bg-transparent aria-disabled:active:bg-transparent';

const TILE =
  'grid size-[40px] place-items-center rounded-small text-secondary font-[650] tabular-nums transition-colors peer-enabled:hover:bg-fill peer-checked:bg-tint peer-checked:text-green peer-checked:ring-[1.5px] peer-checked:ring-green peer-checked:ring-inset peer-checked:hover:bg-tint peer-disabled:font-normal peer-disabled:text-line-strong peer-focus-visible:outline-3 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-ink forced-colors:peer-focus-visible:outline-[CanvasText] forced-colors:peer-checked:peer-focus-visible:outline-[HighlightText]';

interface ArrowProps {
  label: string;
  icon: 'back' | 'chevron';
  isOff: boolean;
  onClick: () => void;
}

// Kept in the tab order when it has nowhere to go, so the focus is not lost on the last press.
function Arrow({ label, icon, isOff, onClick }: ArrowProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={isOff || undefined}
      onClick={isOff ? undefined : onClick}
      className={ARROW}
    >
      <Icon name={icon} />
    </button>
  );
}

interface DayCellProps {
  name: string;
  day: string;
  column: number | undefined;
  isChecked: boolean;
  isOffered: boolean;
  onChange: (day: string) => void;
}

function DayCell({ name, day, column, isChecked, isOffered, onChange }: DayCellProps) {
  return (
    <label
      style={{ gridColumnStart: column }}
      className="relative flex h-[44px] cursor-pointer items-center justify-center has-disabled:cursor-default"
    >
      <input
        type="radio"
        name={name}
        checked={isChecked}
        disabled={!isOffered}
        onChange={() => onChange(day)}
        aria-label={`${shortWeekday(day)} ${dateText(day)}`}
        className="peer sr-only"
      />
      <span className={TILE}>{Number(day.slice(-2))}</span>
    </label>
  );
}

interface CalendarProps {
  /** The days that can be picked, earliest first. */
  days: string[];
  value: string;
  onChange: (day: string) => void;
}

/** One month at a time, Monday first. */
export function Calendar({ days, value, onChange }: CalendarProps) {
  const name = useId();
  const [month, setMonth] = useState(() => monthOf(value));
  return (
    // Seven day columns need nearly the whole width of a narrow phone, so the gutters are thin.
    <fieldset className="min-w-0 px-[6px] py-3">
      <legend className="sr-only">{t('post.when')}</legend>
      <div className="flex items-center justify-between gap-2">
        <p aria-live="polite" className="min-w-0 px-[10px] text-section tabular-nums wrap-anywhere">
          {monthText(month)}
        </p>
        <div className="flex">
          <Arrow
            label={t('post.previousMonth')}
            icon="back"
            isOff={month <= monthOf(days[0]!)}
            onClick={() => setMonth(monthBefore(month))}
          />
          <Arrow
            label={t('post.nextMonth')}
            icon="chevron"
            isOff={month >= monthOf(days.at(-1)!)}
            onClick={() => setMonth(monthAfter(month))}
          />
        </div>
      </div>
      <div className="grid grid-cols-7">
        {WEEK.map((day) => (
          <span key={day} aria-hidden="true" className="py-1 text-center text-xs text-ink-2">
            {shortWeekday(day).slice(0, 2)}
          </span>
        ))}
        {monthDays(month).map((day, index) => (
          <DayCell
            key={day}
            name={name}
            day={day}
            column={index === 0 ? weekColumn(day) : undefined}
            isChecked={day === value}
            isOffered={days.includes(day)}
            onChange={onChange}
          />
        ))}
      </div>
    </fieldset>
  );
}
