import { useId } from 'react';
import { ErrorMessage } from './ErrorMessage';

const CHIP =
  'relative flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-small px-3.5 text-secondary font-[650] ring-1 ring-line-strong ring-inset has-checked:bg-tint has-checked:text-green has-checked:ring-[1.5px] has-checked:ring-green has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink';

interface ChipRadiosProps<Value> {
  legend: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  error?: string;
}

/** One choice out of a set of chips, in place of a drop-down. */
export function ChipRadios<Value extends string | number>(props: ChipRadiosProps<Value>) {
  const { legend, options, value, onChange, error } = props;
  const name = useId();
  return (
    <fieldset
      role="radiogroup"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${name}-error` : undefined}
      // Focus comes here when the server refuses the choice.
      tabIndex={-1}
      className="min-w-0"
    >
      <legend className="mb-1 text-secondary font-[650]">{legend}</legend>
      <div className="flex flex-wrap gap-2 py-1">
        {options.map((option) => (
          <label key={option.value} className={CHIP}>
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="wrap-anywhere tabular-nums">{option.label}</span>
          </label>
        ))}
      </div>
      {error && <ErrorMessage id={`${name}-error`}>{error}</ErrorMessage>}
    </fieldset>
  );
}
