import { useState } from 'react';
import { errorText } from './error-text';
import { useSendState } from './useSendState';

/** An action that leaves the screen says so, and its button stays pending until it has. */
export type Outcome = 'leaving' | void;

export interface Ask {
  /** Tells one asking from the next, so that a late refusal is not shown again. */
  askId: unknown;
  send: () => Promise<Outcome>;
  refusalText?: (error: unknown) => string;
}

/** Sends once however often it is pressed, and keeps what the server said when it refused. */
export function useAsk({ askId, send, refusalText = errorText }: Ask) {
  const { isSending, isPending, setSending } = useSendState();
  const [refusal, setRefusal] = useState<{ text: string; askId: unknown } | null>(null);
  const ask = async () => {
    if (isSending.current) return;
    setSending(true);
    setRefusal(null);
    try {
      if ((await send()) === 'leaving') return;
    } catch (error) {
      setRefusal({ text: refusalText(error), askId });
    }
    setSending(false);
  };
  const isCurrent = refusal !== null && refusal.askId === askId;
  return { ask, isPending, refusal: isCurrent ? refusal.text : null };
}
