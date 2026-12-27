import { TextField } from '@/components/TextField';

const MAX_DIGITS = 2;

interface PointsFieldProps {
  label: string;
  /** What follows from the number, such as "Stefan 7–5". */
  result?: string;
  value: string;
  place: string;
  onChange: (value: string) => void;
}

/** The points of a tiebreak's loser; the winner's follow from them. */
export function PointsField({ label, result, value, place, onChange }: PointsFieldProps) {
  return (
    <div className="mx-4 mt-4">
      <TextField
        label={label}
        hint={result}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        data-place={place}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, MAX_DIGITS))}
      />
    </div>
  );
}
