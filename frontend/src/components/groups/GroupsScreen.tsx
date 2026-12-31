'use client';

import Link from 'next/link';
import { useId } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { LoadError } from '@/components/LoadError';
import { playersText, statusText } from '@/components/tournaments/tournament-text';
import { listMyGroups } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { dateText } from '@/lib/sofia-time';
import { useLoad } from '@/lib/useLoad';
import { GroupList } from './GroupList';
import { useGroupSummaries, type GroupTournament } from './useGroupSummaries';

function NewGroupAction() {
  return (
    <Link
      href="/groups/new"
      className="group relative top-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-[12px] py-1"
    >
      <span className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-gradient-to-b from-ink-btn-top to-ink-btn px-3.5 text-[0.8125rem] font-semibold tracking-[-0.01em] text-on-ink-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(15_17_16/0.18),0_4px_10px_-3px_rgb(15_17_16/0.22)] transition-[transform,filter] group-hover:brightness-110 group-active:scale-[0.97] [&_svg]:size-3.5">
        <Icon name="plus" size="small" />
        {t('groups.new')}
      </span>
    </Link>
  );
}

function ActiveTournaments({ items }: { items: GroupTournament[] }) {
  const titleId = useId();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className="pt-6">
      <h2 id={titleId} className="px-4 pb-2 text-section text-ink">
        {t('group.tournaments')}
      </h2>
      <div className="border-y border-line">
        {items.map(({ groupName, tournament }, index) => {
          const isRunning = tournament.status === 'RUNNING';
          const subtitle = [
            groupName,
            !isRunning && dateText(tournament.startsOn),
            playersText(tournament.entrantCount),
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <Link
              key={tournament.id}
              href={`/tournaments/${tournament.id}`}
              className={cx(
                'flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-fill/45 active:bg-fill/75',
                index < items.length - 1 && 'border-b border-line',
              )}
            >
              <div className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] leading-[1.28] font-[620] tracking-[-0.012em] text-ink wrap-anywhere">
                  {tournament.name}
                </span>
                <span className="mt-0.5 block text-[0.78125rem] leading-[1.35] text-ink-2 wrap-anywhere">
                  {subtitle}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={cx(
                    'text-[0.75rem] font-semibold',
                    isRunning ? 'text-green' : 'text-ink-2',
                  )}
                >
                  {statusText(tournament.status)}
                </span>
                <Icon name="chevron" size="small" className="text-ink-2/60" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const NONE: never[] = [];

function MyGroups() {
  const { result, retry } = useLoad(listMyGroups);
  const groups = result && 'value' in result ? result.value : NONE;
  const { byGroup, tournaments } = useGroupSummaries(groups);
  if (!result) return <FactsSkeleton label={t('groups.loading')} />;
  if ('error' in result) {
    return (
      <div className="pt-9">
        <LoadError error={result.error} onRetry={retry} />
      </div>
    );
  }
  if (result.value.length === 0) {
    return <EmptyState title={t('groups.emptyTitle')} />;
  }
  return (
    <>
      <GroupList groups={result.value} pulseByGroup={byGroup} />
      <ActiveTournaments items={tournaments} />
    </>
  );
}

export function GroupsScreen() {
  return (
    <>
      <Header title={t('groups.title')} actions={<NewGroupAction />} />
      <main className="pb-6">
        <MyGroups />
      </main>
    </>
  );
}
