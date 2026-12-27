import { useEffect } from 'react';

/** Runs when the player comes back to the tab or the app, once however many events say so. */
export function useOnReturn(run: () => Promise<void>) {
  useEffect(() => {
    let isRunning = false;
    const back = () => {
      if (isRunning || document.visibilityState !== 'visible') return;
      isRunning = true;
      void run().finally(() => {
        isRunning = false;
      });
    };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
    return () => {
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('focus', back);
    };
  }, [run]);
}
