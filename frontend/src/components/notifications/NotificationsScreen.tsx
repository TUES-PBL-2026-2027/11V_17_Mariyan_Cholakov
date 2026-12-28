'use client';

import { useRef } from 'react';
import { Header } from '@/components/Header';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { NotificationList } from './NotificationList';
import { useUnread } from './UnreadProvider';

export function NotificationsScreen() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { arrivals } = useUnread();
  return (
    <>
      <Header title={t('notifications.title')} back={backTarget()} titleRef={titleRef} />
      <main className="pb-6">
        {/* A new key reads the list again from its start, for what has arrived since. */}
        <NotificationList key={arrivals} titleRef={titleRef} />
      </main>
    </>
  );
}
