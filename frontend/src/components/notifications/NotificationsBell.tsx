import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/messages';
import { useUnread } from './UnreadProvider';

export function NotificationsBell() {
  const { count } = useUnread();
  const label = count > 0 ? t('notifications.bellNew', { count }) : t('notifications.title');
  return (
    <Link
      href="/notifications"
      aria-label={label}
      className="relative grid size-11 place-items-center rounded-full transition-colors hover:bg-fill active:bg-fill"
    >
      <Icon name="bell" />
      {count > 0 && (
        <span
          data-testid="unread-dot"
          className="absolute top-[9px] right-2.5 size-2.5 rounded-full bg-accent ring-2 ring-header"
        />
      )}
    </Link>
  );
}
