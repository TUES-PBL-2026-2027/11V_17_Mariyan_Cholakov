import { useId } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { PlayerLink } from '@/components/player/PlayerLink';
import type { GameDetails, Player } from '@/lib/api';
import { t } from '@/lib/messages';

function Tags({ ntrp, isOwn }: { ntrp: number | null; isOwn: boolean }) {
  const tag = 'rounded-[8px] px-2 py-0.5 text-[0.8125rem] font-semibold';
  return (
    <>
      {ntrp !== null && (
        <span className={`${tag} bg-tint text-green`}>
          <span className="sr-only">{t('game.levelTag')} </span>
          {ntrp.toFixed(1)}
        </span>
      )}
      {isOwn && <span className={`${tag} bg-accent text-on-accent`}>{t('game.you')}</span>}
    </>
  );
}

function lineParts({ rating, provisional, reliability }: Player, isHost: boolean) {
  return [
    rating !== null && Math.round(rating),
    rating !== null && provisional && t('game.provisional'),
    reliability !== null && (
      <span className="inline-flex items-center gap-1">
        <Icon name="shield" size="small" />
        {t('game.reliable', { percent: reliability })}
      </span>
    ),
    isHost && t('game.host'),
  ].filter((part) => part !== false);
}

/** "1655 · 96% reliable · host", without whatever isn't known. */
function PlayerLine({ player, isHost }: { player: Player; isHost: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-[0.8125rem] text-ink-2">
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
    <li className="relative flex items-center gap-3 py-2.5">
      <Avatar name={player.displayName} size="medium" />
      <div className="min-w-0">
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
    <li className="mt-1 flex items-center gap-3 rounded-small border border-dashed border-line-strong p-3 font-bold text-ink-2">
      <span
        aria-hidden="true"
        className="size-10 shrink-0 rounded-full border border-dashed border-line-strong"
      />
      {count === 1 ? t('game.spot') : t('game.spots', { count })}
    </li>
  );
}

export function PlayerList({ game, hasOpenSpots }: { game: GameDetails; hasOpenSpots: boolean }) {
  const titleId = useId();
  const { participants, capacity, freeSpots, authorId } = game;
  const isDoubles = game.format === 'DOUBLES';
  return (
    <section aria-labelledby={titleId} className="px-4 pt-9">
      <h2 id={titleId} className="mb-4 text-section">
        {isDoubles
          ? t('game.playersCount', { count: participants.length, capacity })
          : t('game.players')}
      </h2>
      <ul>
        {participants.map((player) => (
          <PlayerRow key={player.userId} player={player} isHost={player.userId === authorId} />
        ))}
        {hasOpenSpots && freeSpots > 0 && <OpenSpots count={freeSpots} />}
      </ul>
      {isDoubles && (
        <p className="mt-3 flex items-start gap-2 text-[0.8125rem] text-ink-2">
          <Icon name="groups" size="small" />
          {t('game.doublesHint')}
        </p>
      )}
    </section>
  );
}
