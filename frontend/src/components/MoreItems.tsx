import { useEffect, useRef, useState, type RefObject } from 'react';
import { errorText } from '@/lib/error-text';
import { useNearEnd } from '@/lib/useNearEnd';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';

interface MoreItemsProps {
  hasNext: boolean;
  isLoading: boolean;
  error?: unknown;
  loadMore: () => void;
  moreLabel: string;
}

// The button goes away with the last page, and focus must not fall to the top of the page: it goes
// to the last thing before where the button was.
function focusIfLost(marker: HTMLElement | null) {
  if (!marker || document.activeElement !== document.body) return;
  for (let one = marker.previousElementSibling; one; one = one.previousElementSibling) {
    const last = [...one.querySelectorAll<HTMLElement>('a[href], button')].at(-1);
    if (last) return last.focus();
  }
}

const controlsBeside = (end: HTMLElement) => [
  ...(end.parentElement?.querySelectorAll<HTMLElement>('a[href], button') ?? []),
];

// The new items push the button down and out of sight. Focus left on it would go along, so it moves
// to the first of them, which now stands where the button was.
function useFocusOnNew(endRef: RefObject<HTMLElement | null>, isLoading: boolean) {
  const known = useRef<Set<HTMLElement> | null>(null);
  useEffect(() => {
    const end = endRef.current;
    if (!end) return;
    if (isLoading) {
      known.current = new Set(controlsBeside(end));
      return;
    }
    const before = known.current;
    known.current = null;
    if (!before || !end.contains(document.activeElement)) return;
    controlsBeside(end)
      .find((control) => !before.has(control) && !end.contains(control))
      ?.focus();
  }, [endRef, isLoading]);
}

/** Loads the next page as the end comes near; the button is for a keyboard and after a failure. */
export function MoreItems(props: MoreItemsProps) {
  const { hasNext, isLoading, error, loadMore, moreLabel } = props;
  const [wasFocused, setFocused] = useState(false);
  const isFailed = error !== undefined;
  const endRef = useNearEnd(loadMore, hasNext && !isLoading && !isFailed);
  useFocusOnNew(endRef, isLoading);
  if (!hasNext) return wasFocused && <span ref={focusIfLost} hidden />;
  return (
    <div ref={endRef} onFocus={() => setFocused(true)} className="grid justify-items-center p-4">
      {isFailed && (
        <div className="mb-3">
          <ErrorMessage>{errorText(error)}</ErrorMessage>
        </div>
      )}
      <Button variant="secondary" isPending={isLoading} onClick={loadMore}>
        {moreLabel}
      </Button>
    </div>
  );
}
