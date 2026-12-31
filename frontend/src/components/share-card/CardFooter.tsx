import { stateText } from '@/components/share/share-text';
import { levelRange } from '@/components/games/game-text';
import type { PublicGame } from '@/lib/api';
import type { ShareState } from '@/lib/share-state';
import { CARD_COLORS } from './card-colors';

const SPOT_SIZE = 60;

const tag = {
  display: 'flex',
  fontSize: 26,
  fontWeight: 700,
  background: CARD_COLORS.white,
  color: CARD_COLORS.ink,
  padding: '10px 18px',
  borderRadius: 14,
} as const;

const spot = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: SPOT_SIZE,
  height: SPOT_SIZE,
  borderRadius: SPOT_SIZE / 2,
  border: `3px dashed ${CARD_COLORS.ring}`,
} as const;

const plate = {
  display: 'flex',
  fontSize: 40,
  fontWeight: 800,
  background: CARD_COLORS.clay,
  color: CARD_COLORS.white,
  padding: '12px 28px',
  borderRadius: 16,
} as const;

// Drawn, because a plus of the font does not sit in the middle of the ring.
function Plus() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24">
      <path d="M12 3v18M3 12h18" stroke={CARD_COLORS.onPhoto} strokeWidth="2.5" />
    </svg>
  );
}

function Spots({ count }: { count: number }) {
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} style={spot}>
          <Plus />
        </div>
      ))}
    </div>
  );
}

function Availability({ game, state }: { game: PublicGame; state: ShareState }) {
  const text = stateText(state, game.freeSpots);
  if (state === 'cancelled') return <div style={plate}>{text}</div>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      {state === 'open' && <Spots count={game.freeSpots} />}
      <div style={{ display: 'flex', fontSize: state === 'open' ? 26 : 36, fontWeight: 700 }}>
        {text}
      </div>
    </div>
  );
}

/** The level on the left and what is left to join on the right. */
export function CardFooter({ game, state }: { game: PublicGame; state: ShareState }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 30,
        minHeight: SPOT_SIZE + 4,
      }}
    >
      <div style={tag}>{levelRange(game.levelMin, game.levelMax)}</div>
      <Availability game={game} state={state} />
    </div>
  );
}
