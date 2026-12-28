import type { KeyboardEvent } from 'react';
import { Button } from '@/components/Button';
import { PinnedBar } from '@/components/PinnedBar';
import { RadioRow } from '@/components/RadioRow';
import { SCORE_ERROR_ID } from '@/components/score/check';
import { EntryBoard } from '@/components/score/EntryBoard';
import { EntryControls } from '@/components/score/EntryControls';
import { orient, type Oriented } from '@/components/score/orient';
import { useScoreFocus } from '@/components/score/useScoreFocus';
import type { ScoreEntry } from '@/components/score/useScoreDraft';
import { SubmitBar } from '@/components/SubmitBar';
import { TextAreaField } from '@/components/TextAreaField';
import type { MatchDetails } from '@/lib/api';
import { AUTO_CONFIRM_HOURS, DISPUTE_COMMENT_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';
import { teamsOf } from './sides';
import { opposing } from './status-text';
import { useDisputeForm, type DisputeForm as Form } from './useDisputeForm';

type Reason = Form['reason'];

const REASONS = [
  ['WRONG_SCORE', 'dispute.wrongScore'],
  ['DIDNT_PLAY', 'dispute.didntPlay'],
] as const satisfies readonly (readonly [Reason, string])[];

/** Enter on a radio would send the form, and voiding a match cannot be taken back. */
function holdEnter(event: KeyboardEvent) {
  if (event.key === 'Enter') event.preventDefault();
}

function Reasons({ reason, choose }: Pick<Form, 'reason' | 'choose'>) {
  return (
    <fieldset className="px-4 pt-2" onKeyDown={holdEnter}>
      <legend className="sr-only">{t('dispute.why')}</legend>
      {REASONS.map(([value, label]) => (
        <RadioRow
          key={value}
          name="reason"
          isChecked={reason === value}
          onChange={() => choose(value)}
        >
          {t(label)}
        </RadioRow>
      ))}
    </fieldset>
  );
}

interface ProposalProps {
  entry: ScoreEntry;
  oriented: Oriented;
}

/** The board and keys of the score entry, filled with what was sent. */
function Proposal({ entry, oriented }: ProposalProps) {
  useScoreFocus(entry);
  const teams = teamsOf(oriented);
  const names = [teams[0].name, teams[1].name] as const;
  // The initials are the players' own, not those of "You".
  const [upper, lower] = oriented.sides.map((side) => side[0]!.displayName);
  return (
    <>
      <p className="px-4 pt-5 pb-3 text-secondary font-[650] text-ink-2">
        {t('dispute.realScore')}
      </p>
      <EntryBoard form={entry} names={names} avatars={[upper!, lower!]} />
      <EntryControls form={entry} teams={teams} />
    </>
  );
}

interface OpponentsProps {
  match: MatchDetails;
  viewerId: number;
}

/** What follows from sending, said before it is sent, and what is counted either way. */
function Outcome({ match, viewerId, reason }: OpponentsProps & { reason: Reason }) {
  const isPair = match.format === 'DOUBLES';
  const name = opposing([match.side1, match.side2], viewerId);
  const terms = { name, hours: AUTO_CONFIRM_HOURS };
  const wrong = t(isPair ? 'dispute.wrongNextPair' : 'dispute.wrongNext', terms);
  const notPlayed = t(isPair ? 'dispute.notPlayedNextPair' : 'dispute.notPlayedNext');
  return (
    <div className="mt-auto grid gap-2 px-4 py-5 text-secondary text-ink-2 wrap-anywhere">
      <p>{reason === 'WRONG_SCORE' ? wrong : notPlayed}</p>
      <p>{t(isPair ? 'dispute.countedPair' : 'dispute.counted')}</p>
    </div>
  );
}

function SendBar({ form, matchId }: { form: Form; matchId: number }) {
  if (form.hasChanged) return <ChangedBar matchId={matchId} />;
  const label = form.reason === 'DIDNT_PLAY' ? t('dispute.voidMatch') : t('dispute.send');
  return (
    <SubmitBar
      label={label}
      isPending={form.isPending}
      error={form.entry.failure?.message}
      errorId={SCORE_ERROR_ID}
    />
  );
}

/** Somebody answered first: the way to the match takes the place of sending. */
function ChangedBar({ matchId }: { matchId: number }) {
  return (
    <PinnedBar>
      <p role="alert" className="text-center font-semibold">
        {t('dispute.changed')}
      </p>
      <Button size="large" isPinned isReplace href={`/matches/${matchId}`}>
        {t('dispute.seeMatch')}
      </Button>
    </PinnedBar>
  );
}

function noteLabel({ match, viewerId }: OpponentsProps): string {
  if (match.format === 'DOUBLES') return t('dispute.notePair');
  return t('dispute.note', { name: opposing([match.side1, match.side2], viewerId) });
}

export function DisputeForm({ match, viewerId }: OpponentsProps) {
  const form = useDisputeForm(match, viewerId);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-1 flex-col">
      <Reasons reason={form.reason} choose={form.choose} />
      {form.reason === 'WRONG_SCORE' && (
        <Proposal entry={form.entry} oriented={orient(match, viewerId)} />
      )}
      <div className="px-4 pt-6">
        <TextAreaField
          label={noteLabel({ match, viewerId })}
          maxLength={DISPUTE_COMMENT_MAX_LENGTH}
          value={form.comment}
          onChange={(event) => form.setComment(event.target.value)}
        />
      </div>
      <Outcome match={match} viewerId={viewerId} reason={form.reason} />
      <SendBar form={form} matchId={match.id} />
    </form>
  );
}
