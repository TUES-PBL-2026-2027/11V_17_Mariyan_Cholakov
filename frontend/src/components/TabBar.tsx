'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { Icon } from './Icon';

const TABS = [
  { id: 'games', href: '/games', icon: 'games' },
  { id: 'rankings', href: '/rankings', icon: 'rankings' },
  { id: 'post', href: '/games/new', icon: 'plus' },
  { id: 'groups', href: '/groups', icon: 'groups' },
  { id: 'me', href: '/me', icon: 'me' },
] as const;

type Tab = (typeof TABS)[number];

/** A dot on one tab; the label says to a screen reader what the dot means. */
export interface TabBadge {
  tab: Tab['id'];
  label: string;
}

// The longest match wins, so /games/new lights up Post and not Games too.
function activeHref(pathname: string): string | undefined {
  return TABS.map((tab) => tab.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

function TabIcon({ tab }: { tab: Tab }) {
  if (tab.id !== 'post') return <Icon name={tab.icon} />;
  return (
    <span className="grid size-10 place-items-center rounded-full bg-gradient-to-b from-ink-btn-top to-ink-btn text-on-ink-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_2px_6px_rgb(15_17_16/0.18)]">
      <Icon name={tab.icon} size="small" />
    </span>
  );
}

interface TabLinkProps {
  tab: Tab;
  isActive: boolean;
  badgeLabel?: string;
}

function TabLink({ tab, isActive, badgeLabel }: TabLinkProps) {
  const isPost = tab.id === 'post';
  return (
    <Link
      href={tab.href}
      aria-current={isActive ? 'page' : undefined}
      className={cx(
        'relative flex min-h-13 flex-col items-center justify-center gap-1 py-1 text-[0.72rem] leading-none tracking-[0.01em] transition-[color,transform] active:scale-95',
        isActive ? 'font-bold text-green' : 'font-medium text-ink-2 hover:text-ink',
      )}
    >
      <TabIcon tab={tab} />
      <span className={isPost ? 'sr-only' : undefined}>{t(`nav.${tab.id}`)}</span>
      {badgeLabel && (
        <span className="absolute top-1.5 left-[calc(50%+8px)] size-[7px] rounded-full bg-btn ring-2 ring-card">
          <span className="sr-only">{badgeLabel}</span>
        </span>
      )}
    </Link>
  );
}

interface TabBarViewProps {
  pathname: string;
  badge?: TabBadge;
}

export function TabBarView({ pathname, badge }: TabBarViewProps) {
  const active = activeHref(pathname);
  return (
    <div className="pointer-events-none sticky bottom-0 mt-auto px-4 pt-1.5 pb-(--tab-bar-gap)">
      <nav
        data-tab-bar
        aria-label={t('nav.label')}
        className="pointer-events-auto grid grid-cols-5 items-center rounded-full bg-bar px-1.5 py-1 shadow-[0_6px_24px_rgb(15_17_16/0.1),0_1px_3px_rgb(15_17_16/0.05)] backdrop-blur-xl backdrop-saturate-180"
      >
        {TABS.map((tab) => (
          <TabLink
            key={tab.id}
            tab={tab}
            isActive={tab.href === active}
            badgeLabel={badge?.tab === tab.id ? badge.label : undefined}
          />
        ))}
      </nav>
    </div>
  );
}

export function TabBar({ badge }: { badge?: TabBadge }) {
  return <TabBarView pathname={usePathname()} badge={badge} />;
}
