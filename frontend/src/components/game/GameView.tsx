import { useAccount } from '@/components/account/AccountContext';
import { Header } from '@/components/Header';
import type { GameDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { dateText, dayOf, shortWeekday, timeText } from '@/lib/sofia-time';
import { barState } from './bar-state';
import { GameBar } from './GameBar';
import { GameFacts } from './GameFacts';
import { PlayerList } from './PlayerList';

interface GameViewProps {
  game: GameDetails;
  seenAt: Date;
  show: (game: GameDetails) => void;
  reload: () => void;
}

function GameHeader({ game }: { game: GameDetails }) {
  const day = dayOf(game.startsAt);
  const title = t('game.title', {
    weekday: shortWeekday(day),
    date: dateText(day),
    time: timeText(game.startsAt),
  });
  const format = game.format === 'DOUBLES' ? t('game.doubles') : t('game.singles');
  return (
    <Header
      title={title}
      sub={<span className="wrap-anywhere">{t('game.sub', { format, club: game.clubName })}</span>}
      back={backTarget()}
    />
  );
}

export function GameView({ game, seenAt, show, reload }: GameViewProps) {
  const state = barState(game, useAccount().id, seenAt);
  const isOver = state === 'cancelled' || state === 'started';
  return (
    <>
      <GameHeader game={game} />
      <main className="pb-9">
        {state === 'cancelled' && (
          <p className="mx-4 mt-4 rounded-group bg-fill p-4 font-bold">{t('game.cancelled')}</p>
        )}
        <GameFacts game={game} canBook={state === 'author'} show={show} reload={reload} />
        <PlayerList game={game} hasOpenSpots={!isOver} />
      </main>
      <GameBar game={game} state={state} show={show} reload={reload} />
    </>
  );
}
