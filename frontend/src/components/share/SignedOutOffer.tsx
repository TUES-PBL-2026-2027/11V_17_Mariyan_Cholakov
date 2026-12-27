import { SwitchLine } from '@/components/auth/SwitchLine';
import { Button } from '@/components/Button';
import type { GameFormat } from '@/lib/api';
import { t } from '@/lib/messages';
import { withNext } from '@/lib/next-path';
import type { ShareState } from '@/lib/share-state';
import { FindAnother } from './FindAnother';

const CLOSED_SENTENCES = {
  full: 'game.full',
  started: 'game.started',
  cancelled: 'game.cancelledBar',
} as const;

interface SignedOutOfferProps {
  code: string;
  format: GameFormat;
  state: ShareState;
}

/** Join leads through signing up and back here, which then leads on to the game. */
export function SignedOutOffer({ code, format, state }: SignedOutOfferProps) {
  if (state !== 'open') return <FindAnother reason={t(CLOSED_SENTENCES[state])} />;
  const next = `/g/${code}`;
  return (
    <>
      <Button href={withNext('/register', next)} size="large" isPinned>
        {t(format === 'DOUBLES' ? 'game.joinDoubles' : 'game.join')}
      </Button>
      <SwitchLine
        text={t('auth.register.switch')}
        linkText={t('auth.register.switchLink')}
        href={withNext('/login', next)}
        isCentered
      />
    </>
  );
}
