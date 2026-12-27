import { useState } from 'react';
import { joinGame, type GameDetails } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { joinEffect, type JoinEffect } from '@/lib/join-refusal';
import { useSendState } from '@/lib/useSendState';

interface Refusal {
  text: string;
  effect: JoinEffect;
}

interface JoinListeners {
  /** The answer is left out when the server only said that the player is already in. */
  onJoined: (id: number, game?: GameDetails) => void;
  /** The game has no free place any more, so the server no longer lists it. */
  onGone?: () => void;
  onRefused?: () => void;
}

function useRefusal(id: number, { onJoined, onGone, onRefused }: JoinListeners) {
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const refuse = (error: unknown) => {
    const effect = joinEffect(error);
    if (effect === 'joined') return onJoined(id);
    if (effect !== 'open') onGone?.();
    setRefusal({ text: errorText(error), effect });
    onRefused?.();
  };
  return { refusal, refuse, forget: () => setRefusal(null) };
}

export function useJoin(id: number, listeners: JoinListeners) {
  const { isSending, isPending, setSending } = useSendState();
  const { refusal, refuse, forget } = useRefusal(id, listeners);
  /** `beforeAnswer` runs while the button is still there. */
  const join = async (beforeAnswer: () => void) => {
    if (isSending.current) return;
    setSending(true);
    forget();
    try {
      const game = await joinGame(id);
      beforeAnswer();
      listeners.onJoined(id, game);
      if (game.status === 'FULL') listeners.onGone?.();
    } catch (error) {
      beforeAnswer();
      refuse(error);
    } finally {
      setSending(false);
    }
  };
  return { join, isPending, refusal };
}
