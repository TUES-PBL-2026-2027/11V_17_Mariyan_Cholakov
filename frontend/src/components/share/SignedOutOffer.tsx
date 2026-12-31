import type { GameFormat } from '@/lib/api';
import { t } from '@/lib/messages';
import type { ShareState } from '@/lib/share-state';
import { FindAnother } from './FindAnother';
import { SignUpOffer } from './SignUpOffer';

const CLOSED_SENTENCES = {
  full: 'game.full',
  started: 'game.started',
} as const;

interface SignedOutOfferProps {
  code: string;
  format: GameFormat;
  state: ShareState;
}

/** Join leads through signing up and back here, which then leads on to the game. */
export function SignedOutOffer({ code, format, state }: SignedOutOfferProps) {
  // The notice on the page already says a game was cancelled.
  if (state === 'cancelled') return <FindAnother />;
  if (state !== 'open') return <FindAnother reason={t(CLOSED_SENTENCES[state])} />;
  return (
    <SignUpOffer
      next={`/g/${code}`}
      label={t(format === 'DOUBLES' ? 'game.joinDoubles' : 'game.join')}
    />
  );
}
