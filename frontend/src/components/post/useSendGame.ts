import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createGame, type CreateGameRequest } from '@/lib/api';
import { NO_FAILURE, type Failure } from '@/lib/form-failure';
import { toPostFailure } from '@/lib/post-refusal';
import { useFocusOnFailure } from '@/lib/useFocusOnFailure';
import { useSendState } from '@/lib/useSendState';

/** Posts the game once and moves to its page, or keeps what has to be shown. */
export function useSendGame() {
  const router = useRouter();
  const { isSending, isPending, setSending } = useSendState();
  const [failure, setFailure] = useState<Failure>(NO_FAILURE);
  const formRef = useFocusOnFailure(failure);

  const send = async (request: CreateGameRequest) => {
    if (isSending.current) return;
    setSending(true);
    setFailure(NO_FAILURE);
    try {
      const game = await createGame(request);
      // Stays pending until the page changes. Replaced, so that Back does not lead to the form.
      router.replace(`/games/${game.id}`);
    } catch (error) {
      setSending(false);
      setFailure(toPostFailure(error));
    }
  };
  return { formRef, failure, setFailure, isPending, send };
}
