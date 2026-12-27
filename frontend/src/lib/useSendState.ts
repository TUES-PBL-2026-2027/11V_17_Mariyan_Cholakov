import { useRef, useState } from 'react';

// The ref blocks a second press that arrives before the pending state is rendered.
export function useSendState() {
  const isSending = useRef(false);
  const [isPending, setPending] = useState(false);
  const setSending = (next: boolean) => {
    isSending.current = next;
    setPending(next);
  };
  return { isSending, isPending, setSending };
}
