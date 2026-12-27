import { SwitchLine } from '@/components/auth/SwitchLine';
import { Button } from '@/components/Button';
import { t } from '@/lib/messages';
import { withNext } from '@/lib/next-path';

/** Join leads through signing up or in and back to the link it was pressed on. */
export function SignUpOffer({ next, label }: { next: string; label: string }) {
  return (
    <>
      <Button href={withNext('/register', next)} size="large" isPinned>
        {label}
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
