import { Segmented } from '@/components/Segmented';
import { SETS_TO_WIN } from '@/lib/limits';
import { t } from '@/lib/messages';
import { setsWon, type Side } from './board';
import {
  enteredSets,
  hasThirdSet,
  isKeypadCell,
  toggleMatchTiebreak,
  typeGames,
  type Draft,
} from './draft';
import { Keypad } from './Keypad';
import { MatchTiebreakPoints } from './MatchTiebreak';
import { winText, type Team } from './names';
import { Tiebreaks } from './Tiebreaks';
import type { ScoreEntry } from './useScoreDraft';
import { WinLine } from './WinLine';

interface ControlsProps {
  form: ScoreEntry;
  teams: readonly [Team, Team];
}

/*
 * The keypad, or over it the points of a match tiebreak. The hidden keypad keeps its room, so the
 * switch below never moves from under a finger.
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
      {isTiebreak && <MatchTiebreakPoints teams={teams} form={form} />}
    </div>
  );
}

/** How the third set is played. */
function DeciderFormat({ form }: { form: ScoreEntry }) {
  const { draft, edit } = form;
  return (
    <div className="mx-4 mt-4">
      <Segmented
        legend={t('score.thirdSet')}
        options={[
          { value: 'set', label: t('score.fullSet') },
          { value: 'tiebreak', label: t('score.matchTiebreak') },
        ]}
        value={draft.isMatchTiebreak ? 'tiebreak' : 'set'}
        onChange={() => edit(toggleMatchTiebreak)}
      />
    </div>
  );
}

/** Who wins, once the entered sets decide it. */
function Outcome({ draft, teams }: { draft: Draft; teams: ControlsProps['teams'] }) {
  const won = setsWon(enteredSets(draft));
  const winner: Side = won[0] > won[1] ? 0 : 1;
  if (won[winner] < SETS_TO_WIN) return null;
  return (
    <div className="mx-4 mt-5 text-center text-section">
      <WinLine {...winText(teams, won, winner)} />
    </div>
  );
}

/* Everything that appears as the score is filled in stands below the keys, so they stay put. */
export function EntryControls({ form, teams }: ControlsProps) {
  const { draft } = form;
  return (
    <>
      <CellControl form={form} teams={teams} />
      {hasThirdSet(draft) && <DeciderFormat form={form} />}
      <Tiebreaks form={form} teams={teams} />
      <Outcome draft={draft} teams={teams} />
    </>
  );
}
