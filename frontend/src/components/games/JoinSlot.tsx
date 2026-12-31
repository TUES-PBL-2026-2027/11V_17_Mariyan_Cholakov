import { useEffect, useRef, type MouseEvent, type Ref } from 'react';
import type { FeedItem } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { dateText, dayOf, timeText } from '@/lib/sofia-time';
import { JoinedStatus } from './JoinedStatus';
import type { useJoin } from './useJoin';

interface JoinSlotProps {
  game: FeedItem;
  join: ReturnType<typeof useJoin>;
}

// The button's place is taken by a text, which gets the focus the button had.
function useKeptFocus(isReplaced: boolean) {
  const slotRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const hadFocus = useRef(false);
  useEffect(() => {
    if (isReplaced && hadFocus.current) statusRef.current?.focus();
  }, [isReplaced]);
  const rememberFocus = () => {
    hadFocus.current = slotRef.current?.contains(document.activeElement) ?? false;
  };
  return { slotRef, statusRef, rememberFocus };
}

function statusOf(game: FeedItem, effect: string | undefined) {
  if (game.joined) return 'joined';
  if (effect === 'full' || effect === 'closed') return effect;
  return null;
}

function ClosedStatus({ status, ref }: { status: 'full' | 'closed'; ref: Ref<HTMLSpanElement> }) {
  return (
    <span
      ref={ref}
      tabIndex={-1}
      className="flex min-h-11 items-center text-secondary font-[550] text-ink-2 outline-hidden"
    >
      {t(`games.${status}`)}
    </span>
  );
}

// Keeps a second tap from joining twice without dropping keyboard focus.
function block(event: MouseEvent) {
  event.preventDefault();
}

/**
 * Drawn 36px high inside a 44px target: small on the card, and still easy to tap.
 */
function JoinButton({ game, join, onPress }: JoinSlotProps & { onPress: () => void }) {
  const name = t('games.joinGame', {
    club: game.clubName,
    date: dateText(dayOf(game.startsAt)),
    time: timeText(game.startsAt),
  });
  return (
    <>
      <button
        type="button"
        className="group inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[8px] py-1"
        aria-disabled={join.isPending || undefined}
        aria-busy={join.isPending || undefined}
        onClick={join.isPending ? block : onPress}
      >
        <span className="relative inline-flex h-9 min-w-[74px] items-center justify-center rounded-[8px] bg-gradient-to-b from-btn-top to-btn px-4 text-[0.84375rem] font-semibold tracking-[-0.01em] text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] transition-[transform,filter] group-hover:brightness-105 group-active:scale-[0.97] group-active:brightness-95">
          <span className={cx('inline-flex items-center gap-1.5', join.isPending && 'opacity-0')}>
            {/* The space keeps the two apart in the button's name. */}
            {`${t('games.join')} `}
            <span className="sr-only">{name}</span>
          </span>
          {join.isPending && (
            <span
              aria-hidden="true"
              className="absolute inset-0 m-auto size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
            />
          )}
        </span>
      </button>
      <span role="status" className="sr-only">
        {join.isPending && t('button.pending')}
      </span>
    </>
  );
}

/** The end of a game's card: the way in, or where the player stands. */
export function JoinSlot({ game, join }: JoinSlotProps) {
  const status = statusOf(game, join.refusal?.effect);
  const { slotRef, statusRef, rememberFocus } = useKeptFocus(status !== null);
  return (
    <div ref={slotRef}>
      {!status && (
        <JoinButton game={game} join={join} onPress={() => void join.join(rememberFocus)} />
      )}
      {/* Mounted before it has a text, or the text would not be announced. */}
      <div role="status">
        {status === 'joined' && <JoinedStatus ref={statusRef} tabIndex={-1} />}
        {(status === 'full' || status === 'closed') && (
          <ClosedStatus ref={statusRef} status={status} />
        )}
      </div>
    </div>
  );
}
