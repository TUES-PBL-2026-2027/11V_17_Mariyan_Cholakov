import { t } from '@/lib/messages';

export function CancelledNotice() {
  return (
    <p
      data-cancelled
      tabIndex={-1}
      className="mx-4 border-b border-line py-4 font-bold outline-hidden"
    >
      {t('game.cancelled')}
    </p>
  );
}
