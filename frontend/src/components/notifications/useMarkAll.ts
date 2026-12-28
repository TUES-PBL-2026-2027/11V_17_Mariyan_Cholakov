import { useState } from 'react';
import { markAllNotificationsRead } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { useSendState } from '@/lib/useSendState';
import { useUnread } from './UnreadProvider';

export function useMarkAll(onDone: () => void) {
  const { isSending, isPending, setSending } = useSendState();
  const { setCount } = useUnread();
  const [error, setError] = useState<string>();
  const [isDone, setDone] = useState(false);
  const send = async () => {
    if (isSending.current) return;
    setSending(true);
    setError(undefined);
    setDone(false);
    try {
      await markAllNotificationsRead();
      setCount(0);
      setDone(true);
      onDone();
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setSending(false);
    }
  };
  return { send, isPending, error, isDone };
}
