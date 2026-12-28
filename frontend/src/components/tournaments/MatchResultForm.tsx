import { useId, type FormEvent, type ReactNode } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { missing } from '@/components/score/check';
import { EMPTY_DRAFT, enteredSets } from '@/components/score/draft';
import { EntryBoard } from '@/components/score/EntryBoard';
import { EntryControls } from '@/components/score/EntryControls';
import { team } from '@/components/score/names';
import { refusedSet } from '@/components/score/refused-set';
import { useScoreDraft } from '@/components/score/useScoreDraft';
import { useScoreFocus } from '@/components/score/useScoreFocus';
import { SCORE_ERROR_ID } from '@/components/score/check';
import { SubmitBar } from '@/components/SubmitBar';
import { ApiError, CONFLICT_STATUS, enterTournamentResult } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useSendState } from '@/lib/useSendState';

interface ResultProps {
  tournamentId: number;
  matchId: number;
  opponent: string;
  reload: () => Promise<void>;
}

function useResultForm({ tournamentId, matchId, reload }: ResultProps) {
  const entry = useScoreDraft(EMPTY_DRAFT);
  const { isSending, isPending, setSending } = useSendState();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = missing(entry.draft, false);
    if (problem) return entry.show(problem);
    if (isSending.current) return;
    setSending(true);
    const sets = enteredSets(entry.draft);
    try {
      await enterTournamentResult(tournamentId, matchId, sets);
      // Stays pending until the screen shows the score that now waits.
      await reload();
    } catch (error) {
      const detail = error instanceof ApiError ? error.detail : undefined;
      entry.fail({ message: errorText(error), refused: refusedSet(detail, sets) });
      // Somebody else got there first, or the match has changed.
      if (error instanceof ApiError && error.status === CONFLICT_STATUS) await reload();
    } finally {
      // Also when the screen could not be read again and still offers the form.
      setSending(false);
    }
  };
  return { entry, submit, isPending, error: entry.failure?.message };
}

/**
 * The score of one's own match, with one's own side first. What is given as children stands above
 * the pinned button, outside the form, so that it may have forms of its own.
 */
export function MatchResultForm({ children, ...props }: ResultProps & { children: ReactNode }) {
  const formId = useId();
  const account = useAccount();
  const { entry, submit, isPending, error } = useResultForm(props);
  useScoreFocus(entry);
  const { opponent } = props;
  const teams = [team([account.displayName], true), team([opponent])] as const;
  return (
    <>
      <form id={formId} onSubmit={submit} noValidate className="pb-6">
        <EntryBoard
          form={entry}
          names={[teams[0].name, teams[1].name]}
          avatars={[account.displayName, opponent]}
        />
        <EntryControls form={entry} teams={teams} />
      </form>
      {children}
      <SubmitBar
        form={formId}
        errorId={SCORE_ERROR_ID}
        label={
          <span className="line-clamp-2 wrap-anywhere @max-[14em]:line-clamp-none">
            {t('tournaments.sendTo', { name: opponent })}
          </span>
        }
        isPending={isPending}
        error={error}
      />
    </>
  );
}
