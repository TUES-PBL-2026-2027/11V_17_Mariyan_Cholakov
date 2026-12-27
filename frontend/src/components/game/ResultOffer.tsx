import { useCallback } from 'react';
import { Button } from '@/components/Button';
import { LoadError } from '@/components/LoadError';
import { Sentence } from '@/components/Sentence';
import { getGameResult, type GameResultStatus } from '@/lib/api';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';

function Offer({ gameId, status }: { gameId: number; status: GameResultStatus }) {
  if (status.matchId !== null) {
    return (
      <Button size="large" isPinned href={`/matches/${status.matchId}`}>
        {t('game.seeScore')}
      </Button>
    );
  }
  if (!status.canEnterResult) return <Sentence>{t('game.started')}</Sentence>;
  return (
    <Button size="large" isPinned href={`/games/${gameId}/score`}>
      {t('game.enterScore')}
    </Button>
  );
}

/** What a player of a started game can do about its score. */
export function ResultOffer({ gameId }: { gameId: number }) {
  const load = useCallback(() => getGameResult(gameId), [gameId]);
  const { result, retry } = useLoad(load);
  if (result && 'value' in result) return <Offer gameId={gameId} status={result.value} />;
  // While asking, and after a failure, only what the game itself says is shown.
  return (
    <>
      <Sentence>{t('game.started')}</Sentence>
      {result && <LoadError error={result.error} onRetry={retry} />}
    </>
  );
}
