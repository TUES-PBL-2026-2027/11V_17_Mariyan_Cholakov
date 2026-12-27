'use client';

import Link from 'next/link';
import { useAccount, useProfile } from '@/components/account/AccountContext';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/messages';

function SettingsLink() {
  return (
    <Link
      href="/settings"
      aria-label={t('me.settings')}
      className="grid size-11 place-items-center rounded-full"
    >
      <Icon name="settings" />
    </Link>
  );
}

export function MeScreen() {
  const { displayName } = useAccount();
  const { profile } = useProfile();
  return (
    <>
      <Header title={displayName} sub={profile?.districtName} actions={<SettingsLink />} />
      <main>
        <EmptyState title={t('me.emptyTitle')} text={t('me.emptyText')} />
      </main>
    </>
  );
}
