import { useEffect, useId, useState, type ReactNode, type RefObject } from 'react';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ErrorMessage } from '@/components/ErrorMessage';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { LoadError } from '@/components/LoadError';
import { MoreItems } from '@/components/MoreItems';
import { listNotifications, markNotificationRead, type Notification } from '@/lib/api';
import { t } from '@/lib/messages';
import { usePagedList } from '@/lib/usePagedList';
import { describeNotification, type Described } from './notification-text';
import { NotificationRow } from './NotificationRow';
import { useUnread } from './UnreadProvider';
import { useMarkAll } from './useMarkAll';

interface Row {
  notification: Notification;
  described: Described;
}

const fetchPage = (page: number) => listNotifications({ page });
const idOf = (notification: Notification) => notification.id;
const readNow = (notification: Notification) => ({
  ...notification,
  readAt: notification.readAt ?? new Date().toISOString(),
});

// What this version of the app can't word is left out.
function rowsOf(items: Notification[]): Row[] {
  return items.flatMap((notification) => {
    const described = describeNotification(notification);
    return described ? [{ notification, described }] : [];
  });
}

function useNotifications() {
  const list = usePagedList(fetchPage, idOf);
  const { setCount, countOneRead } = useUnread();
  const [opened] = useState(() => new Set<number>());
  const { latest } = list;
  useEffect(() => {
    if (latest) setCount(latest.unreadCount);
  }, [latest, setCount]);

  const open = ({ id, readAt }: Notification) => {
    if (readAt !== null || opened.has(id)) return;
    opened.add(id);
    countOneRead();
    list.update((one) => (one.id === id ? readNow(one) : one));
    // The player is already on their way; if this fails, the next refresh corrects the badge.
    markNotificationRead(id).catch(() => {});
  };
  return { list, open };
}

interface SectionProps {
  title: string;
  rows: Row[];
  onOpen: (notification: Notification) => void;
  action?: ReactNode;
  error?: string;
}

function Section({ title, rows, onOpen, action, error }: SectionProps) {
  const titleId = useId();
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby={titleId}>
      <div
        className={
          action
            ? 'flex flex-wrap items-center justify-between gap-2 px-4 pt-5 pb-2.5'
            : 'px-4 pt-7 pb-2.5'
        }
      >
        <h2 id={titleId} className="min-w-0 text-section">
          {title}
        </h2>
        {action}
      </div>
      {error && (
        <div className="px-4 pb-2.5">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
      <ul className="border-t border-line">
        {rows.map(({ notification, described }) => (
          <NotificationRow
            key={notification.id}
            described={described}
            createdAt={notification.createdAt}
            isUnread={notification.readAt === null}
            onOpen={() => onOpen(notification)}
          />
        ))}
      </ul>
    </section>
  );
}

export function NotificationList({ titleRef }: { titleRef: RefObject<HTMLHeadingElement | null> }) {
  const { list, open } = useNotifications();
  const { count } = useUnread();
  const markAll = useMarkAll(() => {
    list.update(readNow);
    titleRef.current?.focus();
  });
  if (!list.items) {
    if (list.error === undefined) return <FactsSkeleton label={t('notifications.loading')} />;
    return (
      <div className="pt-9">
        <LoadError error={list.error} onRetry={list.loadMore} />
      </div>
    );
  }
  const rows = rowsOf(list.items);
  const unread = rows.filter(({ notification }) => notification.readAt === null);
  const read = rows.filter(({ notification }) => notification.readAt !== null);
  const markAllButton =
    count > 0 ? (
      <Button variant="secondary" isPending={markAll.isPending} onClick={markAll.send}>
        {t('notifications.markAll')}
      </Button>
    ) : undefined;
  return (
    <>
      {/* Unread ones can be on pages still to come, or of a kind that is not listed. */}
      {markAllButton && unread.length === 0 && (
        <div className="flex flex-col items-end gap-2 px-4 pt-4">
          {markAllButton}
          {markAll.error && <ErrorMessage>{markAll.error}</ErrorMessage>}
        </div>
      )}
      <p role="status" className="sr-only">
        {markAll.isDone && t('notifications.allRead')}
      </p>
      {rows.length === 0 && !list.hasNext && <EmptyState title={t('notifications.emptyTitle')} />}
      <Section
        title={t('notifications.new')}
        rows={unread}
        onOpen={open}
        action={markAllButton}
        error={markAll.error}
      />
      <Section title={t('notifications.earlier')} rows={read} onOpen={open} />
      <MoreItems {...list} moreLabel={t('notifications.more')} />
    </>
  );
}
