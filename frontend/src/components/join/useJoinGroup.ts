import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, CONFLICT_STATUS, joinGroup, NOT_FOUND_STATUS } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { useSendState } from '@/lib/useSendState';

/** `member` and `gone` cannot be tried again; anything else is said above the button. */
export type JoinRefusal = { kind: 'member' } | { kind: 'gone' } | { kind: 'error'; text: string };

function toRefusal(error: unknown): JoinRefusal {
  const status = error instanceof ApiError ? error.status : undefined;
  if (status === CONFLICT_STATUS) return { kind: 'member' };
  if (status === NOT_FOUND_STATUS) return { kind: 'gone' };
  return { kind: 'error', text: errorText(error) };
}

export function useJoinGroup(code: string) {
  const router = useRouter();
  const { isSending, isPending, setSending } = useSendState();
  const [refusal, setRefusal] = useState<JoinRefusal | null>(null);

  const join = async () => {
    if (isSending.current) return;
    setSending(true);
    setRefusal(null);
    try {
      const group = await joinGroup(code);
      // Stays pending until the page changes. Replaced, as there is nothing left to join.
      router.replace(`/groups/${group.id}`);
    } catch (error) {
      setSending(false);
      setRefusal(toRefusal(error));
    }
  };
  return { join: () => void join(), isPending, refusal };
}
