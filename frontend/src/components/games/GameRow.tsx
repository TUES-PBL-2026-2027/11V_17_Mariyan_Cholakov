import { ErrorMessage } from '@/components/ErrorMessage';
import { ListRow } from '@/components/ListRow';
import type { FeedItem } from '@/lib/api';
import { timeText } from '@/lib/sofia-time';
import { gameMeta } from './game-text';
import { JoinSlot } from './JoinSlot';
import { useJoin } from './useJoin';

interface GameRowProps {
  game: FeedItem;
  onJoined: (id: number) => void;
  onGone: () => void;
}

export function GameRow({ game, onJoined, onGone }: GameRowProps) {
  const join = useJoin(game.id, { onJoined, onGone });
  const time = timeText(game.startsAt);
  return (
    <ListRow
      href={`/games/${game.id}`}
      leading={
        <span aria-hidden="true" className="block min-w-[3.875rem] text-time tabular-nums">
          {time}
        </span>
      }
      title={
        <>
          {/* The time beside the row is outside the link, so the link's name says it too. */}
          <span className="sr-only">{time}, </span>
          {game.clubName}
        </>
      }
      meta={gameMeta(game)}
      trailing={<JoinSlot game={game} join={join} />}
      note={join.refusal && <ErrorMessage>{join.refusal.text}</ErrorMessage>}
    />
  );
}
