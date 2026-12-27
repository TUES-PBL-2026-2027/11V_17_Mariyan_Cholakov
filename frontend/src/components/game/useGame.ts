import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getGame, NOT_FOUND_STATUS, type GameDetails } from '@/lib/api';

export type LoadedGame =
  /** `seenAt` is when the answer came, which is what "already started" is judged by. */
  { game: GameDetails; seenAt: Date } | { error: unknown; isMissing: boolean } | null;

const isShown = (loaded: LoadedGame) => loaded !== null && 'game' in loaded;

export function useGame(id: number) {
  const [loaded, setLoaded] = useState<LoadedGame>(null);
  // Counts the games shown, so that an older answer that comes late is dropped.
  const version = useRef(0);
  const show = useCallback((game: GameDetails) => {
    version.current += 1;
    setLoaded({ game, seenAt: new Date() });
  }, []);
  const reload = useCallback(() => {
    const asked = version.current;
    const fail = (error: unknown) => {
      const isMissing = error instanceof ApiError && error.status === NOT_FOUND_STATUS;
      // A game already on the screen stays, with what was said about it, unless it is gone.
      setLoaded((old) => (isShown(old) && !isMissing ? old : { error, isMissing }));
    };
    void getGame(id).then(
      (game) => asked === version.current && show(game),
      (error: unknown) => asked === version.current && fail(error),
    );
  }, [id, show]);
  useEffect(reload, [reload]);
  const retry = () => {
    setLoaded(null);
    reload();
  };
  return { loaded, show, reload, retry };
}
