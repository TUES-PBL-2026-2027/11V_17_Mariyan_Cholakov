import { useId } from 'react';

interface SegmentedProps<Value extends string> {
  /** Names the group for screen readers; it is not shown. */
  legend: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

export function Segmented<Value extends string>(props: SegmentedProps<Value>) {
  const { legend, options, value, onChange } = props;
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2.5">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex min-h-[46px] cursor-pointer items-center justify-center rounded-large bg-fill px-2 py-2 text-center text-secondary font-medium text-ink-2 ring-1 ring-line ring-inset transition-colors hover:text-ink has-checked:bg-tint has-checked:font-[650] has-checked:text-green has-checked:ring-[1.5px] has-checked:ring-green has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="wrap-break-word">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
