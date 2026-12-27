import { useState } from 'react';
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
  endText: string;
}

// The button goes away with the last page, and focus must not fall to the top of the page.
function focusIfLost(element: HTMLElement | null) {
  if (element && document.activeElement === document.body) element.focus();
}

/** Loads the next page as the end comes near; the button is for a keyboard and after a failure. */
export function MoreItems(props: MoreItemsProps) {
  const { hasNext, isLoading, error, loadMore, moreLabel, endText } = props;
  const [wasFocused, setFocused] = useState(false);
  const isFailed = error !== undefined;
  const endRef = useNearEnd(loadMore, hasNext && !isLoading && !isFailed);
  if (!hasNext) {
    return (
      wasFocused && (
        <p
          ref={focusIfLost}
          tabIndex={-1}
          className="p-4 text-center text-secondary text-ink-2 outline-hidden"
        >
          {endText}
        </p>
      )
    );
  }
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
