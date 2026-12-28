import { useEffect, useRef } from 'react';

/**
 * Moves focus to the page's title when what the screen offers has changed and took the focused
 * control with it. Otherwise a keyboard or screen reader starts again from the top of the page.
 */
export function useTitleFocus(offered: string) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previous = useRef(offered);
  useEffect(() => {
    if (previous.current === offered) return;
    previous.current = offered;
    if (document.activeElement === document.body) titleRef.current?.focus();
  }, [offered]);
  return titleRef;
}
