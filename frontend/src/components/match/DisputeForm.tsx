import { Button } from '@/components/Button';
import { PinnedBar } from '@/components/PinnedBar';
import { RadioRow } from '@/components/RadioRow';
import { EntryBoard } from '@/components/score/EntryBoard';
import { EntryControls } from '@/components/score/EntryControls';
import { orient, type Oriented } from '@/components/score/orient';
import { useScoreFocus } from '@/components/score/useScoreFocus';
import type { ScoreEntry } from '@/components/score/useScoreDraft';
import { SubmitBar } from '@/components/SubmitBar';
import { TextAreaField } from '@/components/TextAreaField';
import type { DisputeReason, MatchDetails } from '@/lib/api';
import { DISPUTE_COMMENT_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';
import { REASON_LABELS } from './dispute-text';
import type { GroupRead } from './read-match';
import { teamsOf } from './sides';
import { useDisputeForm, type DisputeForm as Form } from './useDisputeForm';

const REASONS: DisputeReason[] = ['WRONG_SCORE', 'DIDNT_PLAY', 'OTHER'];

function Reasons({ reason, choose }: Pick<Form, 'reason' | 'choose'>) {
  return (
    <fieldset className="px-4 pt-2">
      <legend className="sr-only">{t('dispute.why')}</legend>
      {REASONS.map((value) => (
        <RadioRow
          key={value}
          name="reason"
          isChecked={reason === value}
          onChange={() => choose(value)}
        >
          {t(REASON_LABELS[value])}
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

/** What happens to the match, as far as the page can know it. */
function outcomeText(group: GroupRead, { format }: MatchDetails): string {
  switch (group.kind) {
    case 'known': {
      // Doubles never change a rating, so there is none to wait for.
      const key = format === 'DOUBLES' ? 'dispute.adminSettlesDoubles' : 'dispute.adminSettles';
      return t(key, { group: group.name });
    }
    case 'none':
      return t('dispute.nobodySettles');
    case 'gone':
      return t('dispute.groupGone');
    case 'unknown':
      return t('dispute.ratingsStay');
  }
}

function SendBar({ form, group, matchId }: { form: Form; group: GroupRead; matchId: number }) {
  if (form.hasChanged) return <ChangedBar matchId={matchId} />;
  const label = group.kind === 'none' ? t('dispute.sendVoid') : t('dispute.send');
  return <SubmitBar label={label} isPending={form.isPending} error={form.entry.failure?.message} />;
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

interface DisputeFormProps {
  match: MatchDetails;
  group: GroupRead;
  viewerId: number;
}

export function DisputeForm({ match, group, viewerId }: DisputeFormProps) {
  const form = useDisputeForm(match, viewerId);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-1 flex-col">
      <Reasons reason={form.reason} choose={form.choose} />
      {form.reason === 'WRONG_SCORE' && (
        <Proposal entry={form.entry} oriented={orient(match, viewerId)} />
      )}
      <div className="px-4 pt-6">
        <TextAreaField
          label={t('dispute.note')}
          maxLength={DISPUTE_COMMENT_MAX_LENGTH}
          value={form.comment}
          onChange={(event) => form.setComment(event.target.value)}
        />
      </div>
      <p className="mt-auto px-4 py-5 text-secondary text-ink-2 wrap-anywhere">
        {outcomeText(group, match)}
      </p>
      <SendBar form={form} group={group} matchId={match.id} />
    </form>
  );
}
