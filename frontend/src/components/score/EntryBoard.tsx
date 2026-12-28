import { t } from '@/lib/messages';
import { MAX_SETS } from '@/lib/limits';
import { toColumn, type Side } from './board';
import type { CellEntry } from './BoardCell';
import { cellPlace } from './check';
import { offeredSets, setScore, type Draft } from './draft';
import { Scoreboard } from './Scoreboard';
import type { ScoreEntry } from './useScoreDraft';

interface EntryBoardProps {
  form: ScoreEntry;
  names: readonly [string, string];
  avatars: readonly [string, string];
}

/** What a cell is called, so that it can be told apart without the board around it. */
function cellName(draft: Draft, { set, side }: Draft['selected'], name: string): string {
  const score = setScore(draft, set);
  const { value, tiebreak } = toColumn(score).cells[side];
  const number = set + 1;
  if (score.matchTiebreak) {
    return value === null
      ? t('score.cellNoPoints', { name })
      : t('score.cellPoints', { name, value });
  }
  if (value === null) return t('score.cellEmpty', { name, number });
  if (tiebreak === null) return t('score.cellGames', { name, number, value });
  return t('score.cellTiebreak', { name, number, value, points: tiebreak });
}

export function EntryBoard({ form, names, avatars }: EntryBoardProps) {
  const { draft, failure, select } = form;
  const columns = Array.from({ length: MAX_SETS }, (_, set) =>
    set < offeredSets(draft) ? toColumn(setScore(draft, set)) : null,
  );
  const entry = (set: number, side: Side): CellEntry => ({
    label: cellName(draft, { set, side }, names[side]),
    place: cellPlace(set, side),
    isSelected: draft.selected.set === set && draft.selected.side === side,
    isRefused: failure?.refused === set,
    isInError: failure?.refused === set || failure?.place === cellPlace(set, side),
    onSelect: () => select({ set, side }),
  });
  return <Scoreboard names={names} avatars={avatars} columns={columns} entry={entry} />;
}
