import { useId, useState } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import type { GameDetails } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { dayOf, dayTitle, timeText } from '@/lib/sofia-time';
import { spotsText } from './game-text';

/** Who is in, and a dashed circle for each place still open. */
function Seats({ game }: { game: GameDetails }) {
  const myId = useAccount().id;
  const open = Array.from({ length: game.freeSpots }, (_, place) => place);
  return (
    <div className="flex flex-wrap gap-1.5">
      {game.participants.map((player) => (
        <Avatar
          key={player.userId}
          name={player.displayName}
          label={player.displayName}
          size="tiny"
          tone={player.userId === myId ? 'own' : 'row'}
        />
      ))}
      {open.map((place) => (
        <span
          key={place}
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-full border-[1.5px] border-dashed border-green text-green"
        >
          <Icon name="plus" size="small" />
        </span>
      ))}
    </div>
  );
}

function HostedRow({ game, now }: { game: GameDetails; now: Date }) {
  const isCancelled = game.status === 'CANCELLED';
  return (
    <ListRow
      href={`/games/${game.id}`}
      title={
        <span
          className={cx('inline-flex items-center gap-2 tabular-nums', isCancelled && 'text-ink-2')}
        >
          {!isCancelled && (
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-btn" />
          )}
          {dayTitle(dayOf(game.startsAt), now)} {timeText(game.startsAt)}
        </span>
      }
      meta={game.clubName}
      trailing={
        <span className="text-secondary font-[650] tabular-nums">
          {isCancelled
            ? t('games.cancelled')
            : game.freeSpots > 0
              ? spotsText(game.freeSpots)
              : t('games.full')}
        </span>
      }
      note={!isCancelled && <Seats game={game} />}
    />
  );
}

/** What the player posted, and what was cancelled on them, above the games of others. */
export function HostedGames({ games }: { games: GameDetails[] }) {
  const titleId = useId();
  const [now] = useState(() => new Date());
  const myId = useAccount().id;
  if (games.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className="pt-4 pb-3">
      <h2 id={titleId} className="px-4 text-section">
        {/* A cancelled game can be another player's, which the viewer is not hosting. */}
        {games.every((game) => game.authorId === myId) ? t('games.hosting') : t('games.yours')}
      </h2>
      <ul>
        {games.map((game) => (
          <HostedRow key={game.id} game={game} now={now} />
        ))}
      </ul>
    </section>
  );
}
