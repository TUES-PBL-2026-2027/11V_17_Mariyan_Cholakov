import { TextField } from '@/components/TextField';
import { SCORE_ERROR_ID } from './check';

const MAX_DIGITS = 2;

interface PointsFieldProps {
  label: string;
  /** What follows from the number, such as "Stefan 7–5". */
  result?: string;
  value: string;
  place: string;
  isInError: boolean;
  onChange: (value: string) => void;
}

/** The points of a tiebreak's loser; the winner's follow from them. */
export function PointsField({
  label,
  result,
  value,
  place,
  isInError,
  onChange,
}: PointsFieldProps) {
  return (
    <div className="mx-4 mt-4">
      <TextField
        label={label}
        hint={result}
        errorElsewhere={isInError ? SCORE_ERROR_ID : undefined}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        data-place={place}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, MAX_DIGITS))}
      />
    </div>
  );
}
