import Link from 'next/link';
import { useAccount, useProfile } from '@/components/account/AccountContext';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Icon } from '@/components/Icon';
import type { FeedItem } from '@/lib/api';
import { t } from '@/lib/messages';
import { timeText } from '@/lib/sofia-time';
import { JoinSlot } from './JoinSlot';
import { LevelWords } from './LevelWords';
import { PlayerLineup } from './PlayerLineup';
import { useJoin } from './useJoin';

interface GameCardProps {
  game: FeedItem;
  onJoined: (id: number) => void;
  onGone: () => void;
}

/** Whether the game is one for the player's level. */
function useFits({ levelMin, levelMax, joined }: FeedItem): boolean {
  const ntrp = useProfile().profile?.ntrp;
  return !joined && ntrp !== undefined && ntrp >= levelMin && ntrp <= levelMax;
}

/*
 * The link covers the whole card from underneath, so the button stays its own control. The card is
 * isolated so that the button's z-index can't lift it over the tab bar.
 */
export function GameCard({ game, onJoined, onGone }: GameCardProps) {
  const join = useJoin(game.id, { onJoined, onGone });
  const myId = useAccount().id;
  const fits = useFits(game);
  return (
    <li className="relative isolate rounded-[20px] bg-card shadow-card ring-1 ring-card-ring transition-[box-shadow,transform] ring-inset wrap-anywhere active:scale-[0.99] forced-colors:border">
      {/* The time, the club and what the host says */}
      <div className="px-4 pt-4 pb-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div aria-hidden="true" className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[1.375rem] leading-none font-[760] tracking-[-0.035em] text-ink">
              {timeText(game.startsAt)}
            </span>
            <span className="text-[0.875rem] font-medium tracking-[-0.01em] text-ink-2">
              – {timeText(game.endsAt)}
            </span>
          </div>
          {fits && (
            <span className="text-[0.78125rem] font-semibold tracking-[-0.005em] text-green">
              {t('games.fits')}
            </span>
          )}
        </div>

        <h3 className="mt-2.5 text-[0.96875rem] leading-[1.28] font-[620] tracking-[-0.014em] text-ink">
          <Link href={`/games/${game.id}`} className="after:absolute after:inset-0">
            {/* The time above is hidden from screen readers, so the link's name says it too. */}
            <span className="sr-only">{timeText(game.startsAt)}, </span>
            {game.clubName}
          </Link>
        </h3>

        {game.courtBooked && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.78125rem] leading-[1.3] font-medium text-ink-2 [&_svg]:size-3.5">
            <Icon name="check" size="small" className="text-ink" />
            {t('games.courtBooked')}
          </p>
        )}

        {game.note && (
          <p className="mt-2.5 border-l-2 border-line-strong/30 pl-2.5 text-[0.8125rem] leading-[1.4] text-ink-2">
            “{game.note}”
          </p>
        )}
      </div>

      {/* Who plays */}
      <div className="mx-3">
        <PlayerLineup players={game.players} capacity={game.capacity} myId={myId} />
      </div>

      {/* The level range, and the way in */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2.5 pr-3 pb-2 pl-4">
        <p className="text-[0.78125rem] leading-[1.3] font-medium text-ink-2">
          <LevelWords min={game.levelMin} max={game.levelMax} />
        </p>
        <div className="ml-auto [&_button]:relative [&_button]:z-10">
          <JoinSlot game={game} join={join} />
        </div>
      </div>

      {join.refusal && (
        <div className="px-4 pb-3.5">
          <ErrorMessage>{join.refusal.text}</ErrorMessage>
        </div>
      )}
    </li>
  );
}
