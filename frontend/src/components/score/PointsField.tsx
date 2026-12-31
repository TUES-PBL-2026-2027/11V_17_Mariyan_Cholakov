import { TextField } from '@/components/TextField';
import { MIN_POINT_LEAD, TIEBREAK_POINTS_MAX } from '@/lib/limits';
import { SCORE_ERROR_ID } from './check';

const MAX_DIGITS = 2;
/** The winner's points follow from these, and they have a limit of their own. */
const MOST_FOR_LOSER = TIEBREAK_POINTS_MAX - MIN_POINT_LEAD;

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
  const type = (text: string) => {
    const points = text.replace(/\D/g, '').slice(0, MAX_DIGITS);
    if (Number(points) <= MOST_FOR_LOSER) onChange(points);
  };
  return (
    <div className="mx-4 mt-4">
      <TextField
        label={label}
        hint={result}
        errorElsewhere={isInError ? SCORE_ERROR_ID : undefined}
        inputMode="numeric"
        name={place}
        autoComplete="off"
        value={value}
        data-place={place}
        onChange={(event) => type(event.target.value)}
      />
    </div>
  );
}
