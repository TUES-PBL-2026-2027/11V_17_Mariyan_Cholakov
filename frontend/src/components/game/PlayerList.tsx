import { useId } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { PlayerLink } from '@/components/player/PlayerLink';
import type { GameDetails, Player } from '@/lib/api';
import { levelName } from '@/lib/level';
import { t } from '@/lib/messages';

function Tags({ ntrp, isOwn }: { ntrp: number | null; isOwn: boolean }) {
  const tag = 'min-w-0 wrap-anywhere rounded-[8px] px-2 py-0.5 text-[0.8125rem] font-semibold';
  return (
    <>
      {ntrp !== null && (
        <span className={`${tag} bg-tint text-green`}>
          <span className="sr-only">{t('game.levelTag')} </span>
          {levelName(ntrp)}
        </span>
      )}
      {isOwn && <span className={`${tag} bg-accent text-on-accent`}>{t('game.you')}</span>}
    </>
  );
}

function lineParts({ rating, provisional }: Player, isHost: boolean) {
  return [
    rating !== null && Math.round(rating),
    rating !== null && provisional && t('game.provisional'),
    isHost && t('game.host'),
  ].filter((part) => part !== false);
}

/** "1655 · provisional · host", without whatever isn't known. */
function PlayerLine({ player, isHost }: { player: Player; isHost: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-[0.8125rem] text-ink-2 tabular-nums">
      {lineParts(player, isHost).map((part, index) => (
        <span key={index} className="flex items-center gap-x-1.5">
          {index > 0 && <span aria-hidden="true">·</span>}
          {part}
        </span>
      ))}
    </p>
  );
}

function PlayerRow({ player, isHost }: { player: Player; isHost: boolean }) {
  const isOwn = useAccount().id === player.userId;
  return (
    <li className="relative flex flex-wrap items-center gap-3 py-3">
      <Avatar name={player.displayName} size="medium" tone={isOwn ? 'own' : 'row'} />
      {/* At large text sizes the row is too narrow for both, and the text goes below. */}
      <div className="min-w-0 flex-[1_1_8rem]">
        <div className="flex flex-wrap items-center gap-x-1.5">
          <PlayerLink id={player.userId} isOwn={isOwn}>
            <b className="font-bold wrap-anywhere">{player.displayName}</b>
          </PlayerLink>
          <Tags ntrp={player.ntrp} isOwn={isOwn} />
        </div>
        <PlayerLine player={player} isHost={isHost} />
      </div>
    </li>
  );
}

function OpenSpots({ count }: { count: number }) {
  return (
    <li className="flex items-center gap-3 py-3 font-bold text-ink-2 tabular-nums">
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-green/45 text-green"
      >
        <Icon name="plus" size="small" />
      </span>
      {count === 1 ? t('game.spot') : t('game.spots', { count })}
    </li>
  );
}

export function PlayerList({ game, hasOpenSpots }: { game: GameDetails; hasOpenSpots: boolean }) {
  const titleId = useId();
  const { participants, capacity, freeSpots, authorId } = game;
  const isDoubles = game.format === 'DOUBLES';
  return (
    <section aria-labelledby={titleId} className="px-4 pt-6">
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id={titleId} className="text-section tabular-nums">
          {isDoubles
            ? t('game.playersCount', { count: participants.length, capacity })
            : t('game.players')}
        </h2>
        {isDoubles && <p className="text-[0.8125rem] text-ink-2">{t('game.doublesHint')}</p>}
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {participants.map((player) => (
          <PlayerRow key={player.userId} player={player} isHost={player.userId === authorId} />
        ))}
        {hasOpenSpots && freeSpots > 0 && <OpenSpots count={freeSpots} />}
      </ul>
    </section>
  );
}
