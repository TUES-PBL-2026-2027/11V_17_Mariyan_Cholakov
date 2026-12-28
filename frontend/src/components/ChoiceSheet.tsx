import { useId, type ReactNode } from 'react';
import { useClosingChoice } from '@/lib/useClosingChoice';
import { RadioRow } from './RadioRow';
import { Sheet } from './Sheet';

interface Choice<Value> {
  value: Value;
  label: string;
}

export interface ChoiceSheetProps<Value> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  note?: string;
  choices: Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  /** Under the choices, such as that more of them are on the way. */
  children?: ReactNode;
}

/** A sheet of radios that closes once one is picked. */
export function ChoiceSheet<Value extends string | number | null>(props: ChoiceSheetProps<Value>) {
  const { isOpen, onClose, title, note, choices, value, onChange, children } = props;
  const name = useId();
  const choice = useClosingChoice(isOpen, onClose);
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={title}>
      {note && <p className="-mt-2 mb-2 text-secondary text-ink-2">{note}</p>}
      <div {...choice}>
        <fieldset className="min-w-0">
          <legend className="sr-only">{title}</legend>
          {choices.map((one) => (
            <RadioRow
              // Two groups may share a name, so the value tells the rows apart.
              key={String(one.value)}
              name={name}
              isChecked={one.value === value}
              onChange={() => onChange(one.value)}
            >
              {one.label}
            </RadioRow>
          ))}
        </fieldset>
      </div>
      {/* Outside the choices, or a key on a button here would close the sheet. */}
      {children}
    </Sheet>
  );
}
