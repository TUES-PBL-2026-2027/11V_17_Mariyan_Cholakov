import { useId } from 'react';
import { dateText, shortWeekday } from '@/lib/sofia-time';
import { t } from '@/lib/messages';

const DAY_CLASSES =
  'relative grid min-h-[51px] w-[4.5625rem] shrink-0 cursor-pointer content-center justify-items-center rounded-small bg-option py-2 whitespace-nowrap ring-1 ring-line-strong ring-inset has-checked:bg-tint has-checked:text-green has-checked:ring-[1.5px] has-checked:ring-green has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink';

interface DayStripProps {
  days: string[];
  value: string;
  onChange: (day: string) => void;
}

interface DayTileProps {
  name: string;
  day: string;
  isChecked: boolean;
  onChange: (day: string) => void;
}

function DayTile({ name, day, isChecked, onChange }: DayTileProps) {
  const weekday = shortWeekday(day);
  const date = dateText(day);
  return (
    <label className={DAY_CLASSES}>
      <input
        type="radio"
        name={name}
        checked={isChecked}
        onChange={() => onChange(day)}
        aria-label={`${weekday} ${date}`}
        className="sr-only"
      />
      <span className="text-[1.125rem] leading-[1.1] font-[750]">{weekday}</span>
      <span className={`text-xs leading-[1.1] font-medium ${isChecked ? '' : 'text-ink-2'}`}>
        {date}
      </span>
    </label>
  );
}

/** One row of days that scrolls sideways inside itself. */
export function DayStrip({ days, value, onChange }: DayStripProps) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="text-secondary font-[650]">{t('post.when')}</legend>
      {/* The padding leaves room for the focus ring, which the scrolling box would cut off. */}
      <div className="-mx-4 flex scroll-px-4 gap-2 overflow-x-auto px-4 py-1.5">
        {days.map((day) => (
          <DayTile key={day} name={name} day={day} isChecked={day === value} onChange={onChange} />
        ))}
      </div>
    </fieldset>
  );
}
