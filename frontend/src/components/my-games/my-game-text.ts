import { spotsText } from '@/components/games/game-text';
import type { MyGame } from '@/lib/api';
import { t } from '@/lib/messages';

/** Where the row leads: to the score once there is one or one is due, else to the game. */
export function myGameHref({ id, matchId, canEnterResult }: MyGame): string {
  if (matchId !== null) return `/matches/${matchId}`;
  return canEnterResult ? `/games/${id}/score` : `/games/${id}`;
}

function scoreAction({ matchId, canEnterResult }: MyGame): string | false {
  if (matchId !== null) return t('myGames.seeScore');
  return canEnterResult && t('game.enterScore');
}

function withOthers({ players }: MyGame): string | false {
  const names = players.map((player) => player.displayName).join(', ');
  return names !== '' && t('myGames.with', { names });
}

/** The quiet line under a club's name. Free places and the court only matter before the game. */
export function myGameMeta(game: MyGame, isUpcoming: boolean): string {
  const isCancelled = game.status === 'CANCELLED';
  // Places and the court no longer matter once it is off.
  const isStillOn = isUpcoming && !isCancelled;
  return [
    isCancelled && t('games.cancelled'),
    game.hosting && t('myGames.host'),
    withOthers(game),
    game.format === 'DOUBLES' && t('games.doubles'),
    isStillOn && game.freeSpots > 0 && spotsText(game.freeSpots),
    isStillOn && game.courtBooked && t('game.booked'),
    scoreAction(game),
  ]
    .filter(Boolean)
    .join(' · ');
}
