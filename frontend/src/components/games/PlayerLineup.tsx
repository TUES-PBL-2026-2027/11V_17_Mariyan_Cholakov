import { Icon } from '@/components/Icon';
import type { FeedPlayer } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { initials } from '@/lib/initials';
import { levelName } from '@/lib/level';
import { t } from '@/lib/messages';

const COIN =
  'grid size-[30px] shrink-0 place-items-center rounded-full text-[0.6875rem] font-bold tracking-[-0.01em]';

interface SpotProps {
  /** Undefined for a place nobody has taken. */
  player?: FeedPlayer;
  isOwn: boolean;
}

function Coin({ player, isOwn }: SpotProps) {
  if (!player) {
    return (
      <span
        aria-hidden="true"
        className={cx(
          COIN,
          'border border-dashed border-green/45 bg-card/85 text-green [&_svg]:size-3.5',
        )}
      >
        <Icon name="plus" size="small" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cx(
        COIN,
        isOwn
          ? 'bg-accent text-on-accent ring-1 ring-green/20 ring-inset'
          : 'bg-control text-ink shadow-[0_1px_2px_rgb(15_17_16/0.06)] ring-1 ring-card-ring ring-inset',
      )}
    >
      {initials(player.displayName)}
    </span>
  );
}

const nameOf = ({ player, isOwn }: SpotProps): string => {
  if (!player) return t('games.open');
  return isOwn ? t('game.you') : (player.displayName.split(' ')[0] ?? player.displayName);
};

function Spot(props: SpotProps) {
  const { player } = props;
  const level = player?.ntrp ?? null;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Coin {...props} />
      <div className="min-w-0 flex-1">
        {player ? (
          <>
            <span className="block text-[0.8125rem] leading-[1.2] font-semibold text-ink wrap-anywhere">
              {nameOf(props)}
            </span>
            {level !== null && (
              <span className="mt-0.5 block text-[0.71875rem] leading-[1.2] text-ink-2 wrap-break-word">
                {levelName(level)}
              </span>
            )}
          </>
        ) : (
          <span className="block text-[0.8125rem] leading-[1.2] font-medium text-ink-2">
            {t('games.open')}
          </span>
        )}
      </div>
    </div>
  );
}

interface PlayerLineupProps {
  /** In the order they joined. */
  players: FeedPlayer[];
  capacity: number;
  myId: number;
}

/** The two sides of a match, with a line for the net between them. */
export function PlayerLineup({ players, capacity, myId }: PlayerLineupProps) {
  const places = Array.from({ length: capacity }, (_, place) => ({
    place,
    player: players[place],
  }));
  // Those who join take the two sides in turn.
  const sides = [0, 1].map((side) => places.filter(({ place }) => place % 2 === side));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-[13px] bg-tray px-2.5 py-2.5 ring-1 ring-card-ring/70 ring-inset">
      <div className="flex min-w-0 flex-col gap-2">
        {sides[0]!.map(({ place, player }) => (
          <Spot key={place} player={player} isOwn={player?.userId === myId} />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="flex items-center justify-center self-stretch px-0.5 py-0.5"
      >
        <span className="h-full min-h-6 w-px border-l border-dashed border-line-strong/35" />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        {sides[1]!.map(({ place, player }) => (
          <Spot key={place} player={player} isOwn={player?.userId === myId} />
        ))}
      </div>
    </div>
  );
}
