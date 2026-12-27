import { useEffect, useRef } from 'react';

// Far enough ahead that the next games are usually there before the player is.
const LOOK_AHEAD = '0px 0px 400px 0px';

/** Calls `onNear` while the marked element is close to the screen. */
export function useNearEnd(onNear: () => void, isActive: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isActive || !ref.current) return;
    // A new observer reports at once, so an element still in view asks again after each page.
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && onNear(), {
      rootMargin: LOOK_AHEAD,
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onNear, isActive]);
  return ref;
}
