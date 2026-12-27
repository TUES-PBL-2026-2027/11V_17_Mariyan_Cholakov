import type { ReactNode } from 'react';
import { Radio } from './Radio';

interface RadioRowProps {
  name: string;
  isChecked: boolean;
  onChange: () => void;
  children: ReactNode;
}

/** One choice in a plain list, with its radio at the end. */
export function RadioRow({ name, isChecked, onChange, children }: RadioRowProps) {
  return (
    <label className="flex min-h-13 scroll-mb-24 cursor-pointer items-center justify-between gap-3 border-b border-line py-2 wrap-anywhere last:border-b-0">
      {children}
      <Radio name={name} checked={isChecked} onChange={onChange} />
    </label>
  );
}
