import { useEffect, useState } from 'react';

/** Longer than the second tap of a double tap takes, shorter than reading what changed. */
const TAP_GUARD_MS = 700;

/** True for a moment after buttons appear where another one has just been pressed. */
export function useTapGuard(isNeeded: boolean): boolean {
  const [isGuarded, setGuarded] = useState(isNeeded);
  useEffect(() => {
    if (!isGuarded) return;
    const timer = setTimeout(() => setGuarded(false), TAP_GUARD_MS);
    return () => clearTimeout(timer);
  }, [isGuarded]);
  return isGuarded;
}
