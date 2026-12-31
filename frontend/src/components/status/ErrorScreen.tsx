import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/messages';
import { StatusScreen } from './StatusScreen';

interface ErrorScreenProps {
  onRetry: () => void;
  /** Where the way out leads, and what it is called. */
  home: { href: string; label: string };
  hasTabBar?: boolean;
}

/** Stands in for a screen that broke while being drawn. */
export function ErrorScreen({ onRetry, home, hasTabBar }: ErrorScreenProps) {
  return (
    <StatusScreen
      mark={<Icon name="warning" className="size-24! text-error" />}
      title={t('failure.title')}
      text={t('failure.text')}
      hasTabBar={hasTabBar}
      actions={
        <>
          {/* Only a button at the screen's own edge follows its corners. */}
          <Button size="large" isPinned={!hasTabBar} onClick={onRetry}>
            {t('account.retry')}
          </Button>
          {/* A full load: moving inside the app would keep what broke. */}
          <a
            href={home.href}
            className="flex min-h-11 items-center justify-center text-secondary font-bold text-green underline underline-offset-3 transition-opacity hover:opacity-80"
          >
            {home.label}
          </a>
        </>
      }
    />
  );
}
