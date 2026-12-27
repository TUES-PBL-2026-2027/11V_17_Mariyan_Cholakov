import { useState } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useNearEnd } from './useNearEnd';

interface MoreGamesProps {
  hasNext: boolean;
  isLoading: boolean;
  error?: unknown;
  loadMore: () => void;
}

// The button goes away with the last page, and focus must not fall to the top of the page.
function focusIfLost(element: HTMLElement | null) {
  if (element && document.activeElement === document.body) element.focus();
}

/** Loads the next page as the end comes near; the button is for a keyboard and after a failure. */
export function MoreGames({ hasNext, isLoading, error, loadMore }: MoreGamesProps) {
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
          {t('games.end')}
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
        {t('games.more')}
      </Button>
    </div>
  );
}
