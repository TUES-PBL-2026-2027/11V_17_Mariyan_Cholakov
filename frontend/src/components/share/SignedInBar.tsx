import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { LoadError } from '@/components/LoadError';
import { ApiError, getGameByCode, NOT_FOUND_STATUS } from '@/lib/api';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';
import { FindAnother } from './FindAnother';
import { OpeningGame } from './OpeningGame';

/** Whether the player came back here from a page further on, which must not send them off again. */
const hasCameBack = () => 'navigation' in window && window.navigation.canGoForward;

// The card exists, so a game that is not found for this player is one of a group they are not in.
function Refused({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const isForGroup = error instanceof ApiError && error.status === NOT_FOUND_STATUS;
  if (isForGroup) return <FindAnother reason={t('share.groupOnly')} />;
  return <LoadError error={error} onRetry={onRetry} />;
}

/** Finds the game behind the code and leads there; its id is given to a player who came back. */
function useGameRedirect(code: string) {
  const load = useCallback(() => getGameByCode(code), [code]);
  const { result, retry } = useLoad(load);
  const [cameBack] = useState(hasCameBack);
  const router = useRouter();
  const gameId = result && 'value' in result ? result.value.id : undefined;

  useEffect(() => {
    if (gameId !== undefined && !cameBack) router.replace(`/games/${gameId}`);
  }, [gameId, cameBack, router]);

  const failure = result && 'error' in result ? result : null;
  return { failure, retry, returnedTo: cameBack ? gameId : undefined };
}

/** A signed-in player is led on to the game page, where joining happens as usual. */
export function SignedInBar({ code }: { code: string }) {
  const { failure, retry, returnedTo } = useGameRedirect(code);
  if (failure) return <Refused error={failure.error} onRetry={retry} />;
  if (returnedTo === undefined) return <OpeningGame />;
  return (
    <Button href={`/games/${returnedTo}`} size="large" isPinned>
      {t('share.open')}
    </Button>
  );
}
