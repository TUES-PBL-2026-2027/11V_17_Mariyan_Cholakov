import { useEffect, useRef } from 'react';

/** A closed dialog cannot give focus back to a row that is gone, so it goes to what held it. */
export function useFocusRescue(isOpen: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    const hasClosed = wasOpen.current && !isOpen;
    wasOpen.current = isOpen;
    if (hasClosed && !ref.current?.contains(document.activeElement)) ref.current?.focus();
  }, [isOpen]);
  return ref;
}
