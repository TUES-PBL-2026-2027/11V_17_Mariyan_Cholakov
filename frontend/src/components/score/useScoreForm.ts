import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  ApiError,
  CONFLICT_STATUS,
  enterGameResult,
  getGameResult,
  type GameDetails,
  type GameResultRequest,
} from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { useSendState } from '@/lib/useSendState';
import { missing } from './check';
import { EMPTY_DRAFT, enteredSets, type Draft } from './draft';
import { refusedSet } from './refused-set';
import { useScoreDraft, type ScoreFailure } from './useScoreDraft';

/** A failure to ask leaves the server's own sentence, which is true as well. */
function unasked(error: unknown): null {
  if (error instanceof ApiError) return null;
  throw error;
}

/** The server's refusal, or the match another player's score became in the meantime. */
async function refusal(error: unknown, gameId: number, sent: GameResultRequest) {
  const isConflict = error instanceof ApiError && error.status === CONFLICT_STATUS;
  const status = isConflict ? await getGameResult(gameId).catch(unasked) : null;
  if (status?.matchId) return { takenBy: status.matchId };
  const detail = error instanceof ApiError ? error.detail : undefined;
  return { failure: { message: errorText(error), refused: refusedSet(detail, sent.sets) } };
}

function toRequest({ format }: GameDetails, draft: Draft): GameResultRequest {
  const partnerId = format === 'DOUBLES' ? (draft.partnerId ?? undefined) : undefined;
  return { partnerId, sets: enteredSets(draft) };
}

/** Sends once, and keeps what was entered whatever the answer. */
function useSendScore(gameId: number, fail: (failure: ScoreFailure) => void) {
  const router = useRouter();
  const { isSending, isPending, setSending } = useSendState();
  const [takenBy, setTakenBy] = useState<number | null>(null);
  const send = async (body: GameResultRequest) => {
    if (isSending.current) return;
    setSending(true);
    try {
      const match = await enterGameResult(gameId, body);
      // Stays pending: the screen is being left.
      router.replace(`/matches/${match.id}`);
    } catch (error) {
      const answer = await refusal(error, gameId, body);
      if (answer.takenBy) setTakenBy(answer.takenBy);
      else if (answer.failure) fail(answer.failure);
      setSending(false);
    }
  };
  return { send, isPending, takenBy };
}

export function useScoreForm(game: GameDetails) {
  const entry = useScoreDraft(EMPTY_DRAFT);
  const { send, isPending, takenBy } = useSendScore(game.id, entry.fail);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = missing(entry.draft, game.format === 'DOUBLES');
    if (problem) return entry.show(problem);
    void send(toRequest(game, entry.draft));
  };
  return { ...entry, submit, isPending, takenBy };
}

export type ScoreForm = ReturnType<typeof useScoreForm>;
