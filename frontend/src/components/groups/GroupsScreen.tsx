'use client';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { Hint } from '@/components/Hint';
import { Icon } from '@/components/Icon';
import { LoadError } from '@/components/LoadError';
import { listMyGroups } from '@/lib/api';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';
import { GroupList } from './GroupList';

function MyGroups() {
  const { result, retry } = useLoad(listMyGroups);
  if (!result) return <FactsSkeleton label={t('groups.loading')} />;
  if ('error' in result) {
    return (
      <div className="pt-9">
        <LoadError error={result.error} onRetry={retry} />
      </div>
    );
  }
  if (result.value.length === 0) {
    return <EmptyState title={t('groups.emptyTitle')} text={t('groups.emptyText')} />;
  }
  return <GroupList groups={result.value} />;
}

export function GroupsScreen() {
  return (
    <>
      <Header title={t('groups.title')} sub={t('groups.sub')} />
      <main className="pb-6">
        <MyGroups />
        <div className="grid gap-3 px-4 pt-5">
          <Button href="/groups/new" size="large">
            <Icon name="plus" />
            {t('groups.new')}
          </Button>
          <Hint>{t('groups.hint')}</Hint>
        </div>
      </main>
    </>
  );
}
