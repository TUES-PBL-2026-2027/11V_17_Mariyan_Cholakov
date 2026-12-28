import { Chip } from '@/components/Chip';
import { Hint } from '@/components/Hint';
import { SETS_TO_WIN } from '@/lib/limits';
import { t } from '@/lib/messages';
import { setsWon, setWinner, type Side } from './board';
import {
  enteredSets,
  hasThirdSet,
  isKeypadCell,
  setScore,
  toggleMatchTiebreak,
  typeGames,
  type Draft,
} from './draft';
import { Keypad } from './Keypad';
import { WinnerPicker } from './MatchTiebreak';
import { winText, type Team } from './names';
import { Tiebreaks } from './Tiebreaks';
import type { ScoreEntry } from './useScoreDraft';
import { WinLine } from './WinLine';

interface ControlsProps {
  form: ScoreEntry;
  teams: readonly [Team, Team];
}

/*
 * The keypad, or over it the winner of a match tiebreak. The hidden keypad keeps its room, so the
 * chip below never moves from under a finger that is about to press it again.
 */
function CellControl({ form, teams }: ControlsProps) {
  const { draft, edit } = form;
  const { set, side } = draft.selected;
  const isTiebreak = !isKeypadCell(draft);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start *:[grid-area:1/1]">
      <div style={{ visibility: isTiebreak ? 'hidden' : undefined }}>
        <Keypad
          name={teams[side].name}
          number={set + 1}
          onDigit={(digit) => edit((old) => typeGames(old, digit))}
        />
      </div>
      {isTiebreak && (
        <WinnerPicker
          names={[teams[0].name, teams[1].name]}
          winner={draft.matchWinner}
          onChange={(matchWinner) => edit((old) => ({ ...old, matchWinner }))}
        />
      )}
    </div>
  );
}

/** Who wins, once the entered sets decide it; before that, a word about a single set. */
function Outcome({ draft, teams }: { draft: Draft; teams: ControlsProps['teams'] }) {
  const sets = enteredSets(draft);
  const won = setsWon(sets);
  const winner: Side = won[0] > won[1] ? 0 : 1;
  if (won[winner] >= SETS_TO_WIN) {
    return (
      <div className="mx-4 mt-4 border-t border-line pt-4">
        <WinLine {...winText(teams, won, winner)} />
      </div>
    );
  }
  const isOneSet = sets.length === 1 && setWinner(setScore(draft, 0)) !== null;
  return isOneSet ? (
    <div className="mx-4 mt-4">
      <Hint>{t('score.oneSet')}</Hint>
    </div>
  ) : null;
}

/* Everything that appears as the score is filled in stands below the keys, so they stay put. */
export function EntryControls({ form, teams }: ControlsProps) {
  const { draft, edit } = form;
  return (
    <>
      <CellControl form={form} teams={teams} />
      {hasThirdSet(draft) && (
        <div className="mx-4 mt-4">
          <Chip isPressed={draft.isMatchTiebreak} onClick={() => edit(toggleMatchTiebreak)}>
            <span className="whitespace-normal">{t('score.asMatchTiebreak')}</span>
          </Chip>
        </div>
      )}
      <Tiebreaks form={form} teams={teams} />
      <Outcome draft={draft} teams={teams} />
    </>
  );
}
