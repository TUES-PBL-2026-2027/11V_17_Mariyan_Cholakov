import { t } from '@/lib/messages';

export function CancelledNotice() {
  return <p className="mx-4 mt-4 rounded-group bg-fill p-4 font-bold">{t('game.cancelled')}</p>;
}
