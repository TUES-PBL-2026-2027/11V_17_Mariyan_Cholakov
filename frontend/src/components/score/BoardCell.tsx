import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import type { Cell } from './board';
import { SCORE_ERROR_ID } from './check';

// In pixels: at large text sizes rem cells would not fit side by side. The digit stops growing
// where "10" would no longer fit.
const BOX =
  'flex min-h-[52px] w-[clamp(44px,13vw,52px)] flex-col items-center justify-center rounded-small text-[min(1.75rem,32px)] leading-none tabular-nums';

export interface CellEntry {
  /** What the button is called: whose cell, which set and what is in it. */
  label: string;
  place: string;
  isSelected: boolean;
  isRefused: boolean;
  /** Whether the error on the screen is about this cell. */
  isInError: boolean;
  onSelect: () => void;
}

function Value({ cell }: { cell: Cell }) {
  return (
    <>
      {cell.value}
      {cell.tiebreak !== null && (
        <span className="mt-0.5 text-label">
          <span className="sr-only">{t('score.tiebreakNote')} </span>({cell.tiebreak})
        </span>
      )}
    </>
  );
}

const weightOf = ({ isWinner }: Cell) =>
  isWinner ? 'font-extrabold text-ink' : 'font-medium text-ink-2';

/* One colour for each state: with two on an element the stylesheet's order would pick. */
function toneOf(cell: Cell, { isSelected, isRefused }: CellEntry) {
  if (isRefused) return 'font-extrabold text-error ring-2 ring-error';
  if (isSelected) return 'font-extrabold text-green ring-[1.5px] ring-green';
  return weightOf(cell);
}

const entryClasses = (cell: Cell, entry: CellEntry) =>
  cx(
    BOX,
    'cursor-pointer shadow-[0_1px_2px_rgb(15_17_16/0.1)] ring-inset transition-colors',
    toneOf(cell, entry),
    entry.isSelected ? 'bg-board-selected' : 'bg-board-cell hover:bg-fill active:bg-fill',
  );

/** One number of the board; a button where the score is being entered. */
export function BoardCell({ cell, entry }: { cell: Cell; entry?: CellEntry }) {
  if (!entry) {
    return (
      <span className={cx(BOX, weightOf(cell))}>
        <Value cell={cell} />
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={entry.label}
      aria-pressed={entry.isSelected}
      aria-describedby={entry.isInError ? SCORE_ERROR_ID : undefined}
      data-refused={entry.isRefused || undefined}
      data-place={entry.place}
      data-cell
      onClick={entry.onSelect}
      className={entryClasses(cell, entry)}
    >
      <Value cell={cell} />
    </button>
  );
}
