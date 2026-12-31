import { useId } from 'react';
import { cx } from '@/lib/class-names';
import { xOf, yOf, type Scale } from './chart-geometry';

// The drawing is stretched to the plot, so its own units are percentages.
const VIEW = 100;
// Keeps a stroke the same width however the drawing is stretched.
const STEADY = { vectorEffect: 'non-scaling-stroke' };

const percent = (fraction: number) => `${fraction * VIEW}%`;

// Text stays outside the drawing, where it can't shrink or stretch with it.
export function TickLabels({ scale }: { scale: Scale }) {
  return (
    <div aria-hidden="true" className="relative w-9 text-xs text-ink-2 tabular-nums">
      {scale.ticks.map((tick) => (
        <span
          key={tick}
          className="absolute left-0 -translate-y-1/2"
          style={{ top: percent(yOf(tick, scale)) }}
        >
          {tick}
        </span>
      ))}
    </div>
  );
}

function Gridlines({ scale }: { scale: Scale }) {
  return scale.ticks.map((tick) => {
    const y = yOf(tick, scale) * VIEW;
    return <line key={tick} x1="0" x2={VIEW} y1={y} y2={y} {...STEADY} className="stroke-line" />;
  });
}

function Crosshair({ x }: { x: number }) {
  return <line x1={x} x2={x} y1="0" y2={VIEW} {...STEADY} className="stroke-line-strong" />;
}

function Line({ values, scale, active }: PlotProps) {
  const gradId = useId();
  const coords = values.map((value, index) => ({
    x: xOf(index, values.length) * VIEW,
    y: yOf(value, scale) * VIEW,
  }));
  const points = coords.map(({ x, y }) => `${x},${y}`);
  const first = coords[0];
  const last = coords.at(-1);
  const area = first && last ? `${points.join(' ')} ${last.x},${VIEW} ${first.x},${VIEW}` : '';
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      preserveAspectRatio="none"
      fill="none"
      className="absolute inset-0 size-full overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--green)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--green)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Gridlines scale={scale} />
      {area && <polygon points={area} fill={`url(#${gradId})`} />}
      {active !== null && <Crosshair x={xOf(active, values.length) * VIEW} />}
      <polyline
        points={points.join(' ')}
        {...STEADY}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-green"
      />
    </svg>
  );
}

// Not part of the drawing, which would stretch a circle into an ellipse.
function Dot({ x, y, isLatest, isLarge }: DotProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'absolute -translate-1/2 rounded-full border-[3px] border-green',
        isLarge ? 'size-[19px]' : 'size-[15px]',
        isLatest ? 'bg-accent' : 'bg-card',
      )}
      style={{ left: percent(x), top: percent(y) }}
    />
  );
}

interface PlotProps {
  values: number[];
  scale: Scale;
  active: number | null;
}

interface DotProps {
  x: number;
  y: number;
  isLatest: boolean;
  isLarge?: boolean;
}

export function ChartPlot({ values, scale, active }: PlotProps) {
  const latest = values.length - 1;
  const dots = values.map((value, index) => ({
    x: xOf(index, values.length),
    y: yOf(value, scale),
    isLatest: index === latest,
  }));
  const rest = active === latest ? undefined : dots[latest];
  const inspected = active === null ? undefined : dots[active];
  return (
    <>
      <Line values={values} scale={scale} active={active} />
      {rest && <Dot {...rest} />}
      {inspected && <Dot {...inspected} isLarge />}
    </>
  );
}
