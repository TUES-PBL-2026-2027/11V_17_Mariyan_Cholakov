import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, NOT_FOUND_STATUS } from './api';

export type Shown<T> =
  /** `seenAt` is when the answer came, which is what "already happened" is judged by. */
  { value: T; seenAt: Date } | { error: unknown; isMissing: boolean } | null;

const hasValue = <T>(shown: Shown<T>) => shown !== null && 'value' in shown;

function failed<T>(old: Shown<T>, error: unknown): Shown<T> {
  const isMissing = error instanceof ApiError && error.status === NOT_FOUND_STATUS;
  // What is already on the screen stays, with what was said about it, unless it is gone.
  return hasValue(old) && !isMissing ? old : { error, isMissing };
}

/**
 * One thing that is read, shown, and can be replaced by the answer to an action or read again.
 * `read` must be the same function every time.
 */
export function useShown<T>(read: () => Promise<T>) {
  const [shown, setShown] = useState<Shown<T>>(null);
  // Counts the reads and the answers to actions, so that only the newest of them is shown.
  const version = useRef(0);
  const show = useCallback((value: T) => {
    version.current += 1;
    setShown({ value, seenAt: new Date() });
  }, []);
  const reload = useCallback(() => {
    const asked = ++version.current;
    return read().then(
      (value) => {
        if (asked === version.current) show(value);
      },
      (error: unknown) => {
        if (asked === version.current) setShown((old) => failed(old, error));
      },
    );
  }, [read, show]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const retry = () => {
    setShown(null);
    void reload();
  };
  return { shown, show, reload, retry };
}
