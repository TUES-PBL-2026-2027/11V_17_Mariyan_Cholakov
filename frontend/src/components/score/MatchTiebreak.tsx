import { useId } from 'react';
import { TIEBREAK_POINTS_MAX } from '@/lib/limits';
import { t } from '@/lib/messages';
import { SIDES, type Side } from './board';
import { matchPointsPlace, SCORE_ERROR_ID } from './check';
import type { Team } from './names';
import type { ScoreEntry } from './useScoreDraft';

const MAX_DIGITS = 2;

interface PointsProps {
  team: Team;
  side: Side;
  form: ScoreEntry;
}

function Points({ team, side, form }: PointsProps) {
  const id = useId();
  const place = matchPointsPlace(side);
  const isInError = form.failure?.place === place;
  const type = (text: string) => {
    const points = text.replace(/\D/g, '').slice(0, MAX_DIGITS);
    if (Number(points) > TIEBREAK_POINTS_MAX) return;
    form.edit((old) => {
      const matchPoints: [string, string] = [...old.matchPoints];
      matchPoints[side] = points;
      return { ...old, matchPoints };
    });
  };
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-center text-secondary font-semibold wrap-anywhere">
        {team.name}
      </label>
      <input
        id={id}
        aria-label={
          team.isViewer
            ? t('score.yourMatchPoints')
            : t('score.theirMatchPoints', { name: team.name })
        }
        aria-invalid={isInError || undefined}
        aria-describedby={isInError ? SCORE_ERROR_ID : undefined}
        inputMode="numeric"
        name={place}
        autoComplete="off"
        placeholder="0"
        value={form.draft.matchPoints[side]}
        data-place={place}
        onChange={(event) => type(event.target.value)}
        className="h-20 w-full min-w-0 scroll-mb-28 rounded-large bg-control text-center text-[2rem] font-bold tabular-nums shadow-[0_1px_2px_rgb(15_17_16/0.14)] ring-green ring-inset placeholder:text-ink-2/40 focus-visible:ring-2 aria-invalid:ring-2 aria-invalid:ring-error"
      />
    </div>
  );
}

/** Stands where the keypad does: both players' points, and the winner follows from them. */
export function MatchTiebreakPoints({
  teams,
  form,
}: {
  teams: readonly [Team, Team];
  form: ScoreEntry;
}) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="mx-4 mt-5 grid gap-3">
      <p id={labelId} className="text-center text-secondary font-semibold text-ink-2">
        {t('score.matchTiebreakRule')}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {SIDES.map((side) => (
          <Points key={side} team={teams[side]} side={side} form={form} />
        ))}
      </div>
    </div>
  );
}
