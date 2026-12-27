import { useId } from 'react';
import { Chip } from '@/components/Chip';
import { t } from '@/lib/messages';
import { SIDES, type Side } from './board';
import { WINNER_PLACE } from './check';

interface WinnerPickerProps {
  names: readonly [string, string];
  winner: Side | null;
  onChange: (winner: Side) => void;
}

/** Stands where the keypad does while the match tiebreak is chosen. */
export function WinnerPicker({ names, winner, onChange }: WinnerPickerProps) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="mx-4 mt-5 grid grid-cols-[minmax(0,1fr)] gap-2"
    >
      <p id={labelId} className="text-secondary font-[650]">
        {t('score.whoWon')}
      </p>
      <div
        tabIndex={-1}
        data-place={WINNER_PLACE}
        className="flex flex-wrap gap-2 outline-hidden [&>button]:whitespace-normal"
      >
        {SIDES.map((side) => (
          <Chip key={side} isPressed={winner === side} onClick={() => onChange(side)}>
            <span className="min-w-0 wrap-anywhere">{names[side]}</span>
          </Chip>
        ))}
      </div>
    </div>
  );
}
