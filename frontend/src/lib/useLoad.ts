import { useEffect, useState } from 'react';

export type Loaded<T> = { value: T } | { error: unknown } | null;

/** For a part that is simply left out while it is waited for, and when it fails. */
export const valueOf = <T>(result: Loaded<T>): T | null =>
  result && 'value' in result ? result.value : null;

/** Loads once on arrival and again on retry. `load` must be the same function every time. */
export function useLoad<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Loaded<T>>(null);

  useEffect(() => {
    let isCurrent = true;
    load().then(
      (value) => isCurrent && setResult({ value }),
      (error: unknown) => isCurrent && setResult({ error }),
    );
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  const retry = () => {
    setResult(null);
    setAttempt((count) => count + 1);
  };
  return { result, retry };
}
