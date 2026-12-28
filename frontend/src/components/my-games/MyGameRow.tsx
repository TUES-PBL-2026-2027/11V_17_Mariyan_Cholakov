import { startParts } from '@/components/games/game-text';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import type { MyGame } from '@/lib/api';
import { myGameHref, myGameMeta } from './my-game-text';

interface MyGameRowProps {
  game: MyGame;
  /** Which list the server put it in; the clock here is not asked. */
  isUpcoming: boolean;
}

export function MyGameRow({ game, isUpcoming }: MyGameRowProps) {
  const { time, weekday, date } = startParts(game.startsAt);
  const day = `${weekday} ${date}`;
  return (
    <ListRow
      href={myGameHref(game)}
      leading={
        <span aria-hidden="true" className="block min-w-[3.875rem]">
          <span className="block text-time tabular-nums">{time}</span>
          <span className="mt-1 block text-[0.8125rem] text-ink-2">{day}</span>
        </span>
      }
      title={
        <>
          {/* The time beside the row is outside the link, so the link's name says it too. */}
          <span className="sr-only">
            {time}, {day},{' '}
          </span>
          {game.clubName}
        </>
      }
      meta={myGameMeta(game, isUpcoming)}
      trailing={<Icon name="chevron" size="small" className="text-ink-2" />}
    />
  );
}
