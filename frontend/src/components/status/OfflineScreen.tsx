import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { t } from '@/lib/messages';
import { StatusScreen } from './StatusScreen';

export function OfflineScreen() {
  return (
    <StatusScreen
      mark={<Logo variant="symbol" tone="ball" className="size-24" />}
      title={t('offline.title')}
      text={t('offline.text')}
      actions={
        // The address is still the one that was asked for, so loading it again is the retry.
        <Button href="" isFullLoad size="large" isPinned>
          {t('account.retry')}
        </Button>
      }
    />
  );
}
