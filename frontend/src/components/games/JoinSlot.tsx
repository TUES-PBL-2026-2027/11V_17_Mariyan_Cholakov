import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import type { FeedItem } from '@/lib/api';
import { t } from '@/lib/messages';
import { dateText, dayOf, timeText } from '@/lib/sofia-time';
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

function JoinButton({ game, join, onPress }: JoinSlotProps & { onPress: () => void }) {
  const name = t('games.joinGame', {
    club: game.clubName,
    date: dateText(dayOf(game.startsAt)),
    time: timeText(game.startsAt),
  });
  return (
    <Button isPending={join.isPending} onClick={onPress}>
      {/* The space keeps the two apart in the button's name. */}
      {`${t('games.join')} `}
      <span className="sr-only">{name}</span>
    </Button>
  );
}

/** The end of a game's row: the way in, or where the player stands. */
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
        {status && (
          <span
            ref={statusRef}
            tabIndex={-1}
            className={
              status === 'joined'
                ? 'flex min-h-11 items-center gap-2 text-secondary font-[650] text-green outline-hidden'
                : 'flex min-h-11 items-center text-secondary font-[550] text-ink-2 outline-hidden'
            }
          >
            {status === 'joined' && <Icon name="check" size="small" />}
            {t(`games.${status}`)}
          </span>
        )}
      </div>
    </div>
  );
}
