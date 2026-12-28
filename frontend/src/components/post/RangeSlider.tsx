import { NTRP_LEVELS, NTRP_MAX, NTRP_MIN, NTRP_STEP } from '@/lib/limits';
import { t } from '@/lib/messages';
import { moveHandle, positionOf, type Handle, type Levels } from './range';
import { useRangeDrag } from './useRangeDrag';

const HANDLES = [
  { handle: 'levelMin', label: 'post.lowest' },
  { handle: 'levelMax', label: 'post.highest' },
] as const;

const percent = (position: number) => `${position * 100}%`;

interface SliderProps {
  levels: Levels;
  onChange: (levels: Levels) => void;
}

type ThumbProps = SliderProps & { handle: Handle; label: string };

// The input serves the keyboard and screen readers; what is seen is the circle after it.
function Thumb({ handle, label, levels, onChange }: ThumbProps) {
  return (
    <span className="contents">
      <input
        type="range"
        min={NTRP_MIN}
        max={NTRP_MAX}
        step={NTRP_STEP}
        value={levels[handle]}
        aria-label={label}
        aria-valuetext={levels[handle].toFixed(1)}
        onChange={(event) => onChange(moveHandle(levels, handle, Number(event.target.value)))}
        className="peer pointer-events-none absolute inset-0 m-0 w-full opacity-0"
      />
      <span
        aria-hidden="true"
        style={{ left: percent(positionOf(levels[handle])) }}
        className="absolute top-1/2 size-[24px] -translate-1/2 rounded-full border-[3px] border-ground bg-accent ring-2 ring-btn peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink"
      />
    </span>
  );
}

function Track({ levelMin, levelMax }: Levels) {
  const from = positionOf(levelMin);
  return (
    <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2">
      <span className="absolute inset-0 rounded-[3px] bg-line" />
      <span
        style={{ left: percent(from), width: percent(positionOf(levelMax) - from) }}
        className="absolute inset-y-0 rounded-[3px] bg-btn forced-colors:bg-[CanvasText]"
      />
    </span>
  );
}

function Ticks() {
  return (
    <div aria-hidden="true" className="relative mx-3 h-5 text-[0.8125rem] text-ink-2">
      {NTRP_LEVELS.map((level) => (
        <span
          key={level}
          style={{ left: percent(positionOf(level)) }}
          className="absolute -translate-x-1/2"
        >
          {level.toFixed(1)}
        </span>
      ))}
    </div>
  );
}

/** Two handles on one track, for the lowest and the highest level. */
export function RangeSlider({ levels, onChange }: SliderProps) {
  const drag = useRangeDrag(levels, onChange);
  return (
    <div>
      <div {...drag} className="relative mx-3 h-11 cursor-pointer touch-pan-y select-none">
        <Track {...levels} />
        {HANDLES.map(({ handle, label }) => (
          <Thumb key={handle} handle={handle} label={t(label)} {...{ levels, onChange }} />
        ))}
      </div>
      <Ticks />
    </div>
  );
}
