import { formatName, startParts } from '@/components/games/game-text';
import type { PublicGame } from '@/lib/api';
import type { ShareState } from '@/lib/share-state';
import { CARD_COLORS } from './card-colors';
import { CardFooter } from './CardFooter';
import { CardLogo } from './CardLogo';

const card = {
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  height: '100%',
  padding: '52px 64px 56px',
  color: CARD_COLORS.onPhoto,
  fontFamily: 'Geist',
  fontWeight: 600,
} as const;

const pill = {
  display: 'flex',
  fontSize: 24,
  color: CARD_COLORS.white,
  border: `2px solid ${CARD_COLORS.outline}`,
  padding: '7px 18px',
  borderRadius: 999,
} as const;

// Beside the ball, on two lines at most, so a long name never pushes the footer off the picture.
const club = {
  display: 'block',
  marginTop: 18,
  maxWidth: 660,
  fontSize: 34,
  lineHeight: 1.25,
  wordBreak: 'break-word',
  lineClamp: 2,
} as const;

function Time({ startsAt, isCancelled }: { startsAt: string; isCancelled: boolean }) {
  const { weekday, date, time } = startParts(startsAt);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', opacity: isCancelled ? 0.6 : 1 }}>
      <div style={{ display: 'flex', fontSize: 32 }}>{`${weekday} ${date}`}</div>
      <div
        style={{
          display: 'flex',
          fontSize: 156,
          fontWeight: 800,
          letterSpacing: '-0.045em',
          lineHeight: 0.88,
          marginTop: 4,
        }}
      >
        {time}
      </div>
    </div>
  );
}

/** What a group chat sees of a game. It shows only what anyone with the link may know. */
export function ShareCard({ game, state }: { game: PublicGame; state: ShareState }) {
  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <CardLogo />
        <div style={pill}>{formatName(game.format)}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
        <Time startsAt={game.startsAt} isCancelled={state === 'cancelled'} />
        <div style={club}>{game.clubName}</div>
      </div>
      <CardFooter game={game} state={state} />
    </div>
  );
}
