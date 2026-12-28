import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { missing } from '@/components/score/check';
import { draftFrom, enteredSets, isSameScore } from '@/components/score/draft';
import { asSeenBy } from '@/components/score/orient';
import { refusedSet } from '@/components/score/refused-set';
import { useScoreDraft, type ScoreFailure } from '@/components/score/useScoreDraft';
import {
  ApiError,
  CONFLICT_STATUS,
  disputeMatch,
  type DisputeRequest,
  type MatchDetails,
} from '@/lib/api';
import { returnTo } from '@/lib/back-target';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useSendState } from '@/lib/useSendState';

/** What the server refused, with the set it names, if it names one. */
function refusal(error: unknown, sent: DisputeRequest): ScoreFailure {
  const detail = error instanceof ApiError ? error.detail : undefined;
  const refused = refusedSet(detail, sent.proposedSets ?? []);
  if (refused === null) return { message: errorText(error), refused };
  // The server writes the games from the first side's view, which may not be how the board reads.
  return { message: t('dispute.impossibleSet', { number: refused + 1 }), refused };
}

/** Sends once, and keeps what was entered whatever the answer. */
function useSendDispute(matchId: number, fail: (failure: ScoreFailure) => void) {
  const router = useRouter();
  const { isSending, isPending, setSending } = useSendState();
  const [hasChanged, setChanged] = useState(false);
  const send = async (body: DisputeRequest) => {
    if (isSending.current) return;
    setSending(true);
    try {
      await disputeMatch(matchId, body);
      // Stays pending: the screen is being left.
      returnTo(`/matches/${matchId}`, router);
    } catch (error) {
      if (error instanceof ApiError && error.status === CONFLICT_STATUS) setChanged(true);
      else fail(refusal(error, body));
      setSending(false);
    }
  };
  return { send, isPending, hasChanged };
}

export function useDisputeForm(match: MatchDetails, viewerId: number) {
  const sent = asSeenBy(match, viewerId, match.sets);
  const entry = useScoreDraft(draftFrom(sent));
  const [reason, setReason] = useState<DisputeRequest['reason']>('WRONG_SCORE');
  const [comment, setComment] = useState('');
  const sending = useSendDispute(match.id, entry.fail);
  const choose = (next: DisputeRequest['reason']) => {
    setReason(next);
    entry.fail(null);
  };
  /** The score the viewer proposes, or null after saying why it cannot be sent. */
  const proposal = () => {
    const problem = missing(entry.draft, false);
    if (problem) {
      entry.show(problem);
      return null;
    }
    const sets = enteredSets(entry.draft);
    if (isSameScore(sets, sent)) {
      entry.fail({ message: t('dispute.same') });
      return null;
    }
    return asSeenBy(match, viewerId, sets);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const proposedSets = reason === 'WRONG_SCORE' ? proposal() : undefined;
    if (proposedSets === null) return;
    void sending.send({ reason, comment: comment.trim() || undefined, proposedSets });
  };
  return { entry, reason, choose, comment, setComment, submit, ...sending };
}

export type DisputeForm = ReturnType<typeof useDisputeForm>;
