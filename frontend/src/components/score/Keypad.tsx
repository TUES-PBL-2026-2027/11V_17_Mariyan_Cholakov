import { useId } from 'react';
import { MAX_GAMES_IN_SET } from '@/lib/limits';
import { t } from '@/lib/messages';

const DIGITS = Array.from({ length: MAX_GAMES_IN_SET + 1 }, (_, digit) => digit);

interface KeypadProps {
  name: string;
  number: number;
  onDigit: (digit: number) => void;
}

/** One line unless the text is very large, so that the keys do not move; the set is never cut. */
function CellLabel({ id, name, number }: { id: string; name: string; number: number }) {
  return (
    <>
      <p id={id} aria-live="polite" className="sr-only">
        {t('score.keypad', { name, number })}
      </p>
      <p aria-hidden="true" className="flex gap-1 text-secondary font-[650] whitespace-nowrap">
        <span className="min-w-0 truncate @max-[14em]:whitespace-normal">{name}</span>
        <span>{t('score.keypadSet', { number })}</span>
      </p>
    </>
  );
}

/** The games of one cell: the label says whose, and is read out as it moves on. */
export function Keypad({ name, number, onDigit }: KeypadProps) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="@container mx-4 mt-5 grid grid-cols-[minmax(0,1fr)] gap-2"
    >
      <CellLabel id={labelId} name={name} number={number} />
      <div className="grid grid-cols-4 gap-2">
        {DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => onDigit(digit)}
            className="min-h-14 scroll-mb-28 touch-manipulation rounded-large bg-control text-[min(1.5rem,32px)] font-bold tabular-nums ring-1 ring-line-strong ring-inset active:bg-tint"
          >
            {digit}
          </button>
        ))}
      </div>
    </div>
  );
}
