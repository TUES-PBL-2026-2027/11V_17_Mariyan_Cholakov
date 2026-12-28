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
    <span className="grid h-9 w-11 place-items-center rounded-large bg-btn text-on-btn">
      <Icon name={tab.icon} />
    </span>
  );
}

interface TabLinkProps {
  tab: Tab;
  isActive: boolean;
  badgeLabel?: string;
}

function TabLink({ tab, isActive, badgeLabel }: TabLinkProps) {
  return (
    <Link
      href={tab.href}
      aria-current={isActive ? 'page' : undefined}
      className={cx(
        'relative flex min-h-(--tab-bar-height) flex-col items-center gap-[3px] pt-[9px] pb-1.5 text-label tracking-[0.01em]',
        isActive ? 'font-bold text-green' : 'font-semibold text-ink-2',
      )}
    >
      {isActive && <span className="absolute inset-x-[28%] -top-px h-0.5 bg-btn" />}
      <TabIcon tab={tab} />
      {t(`nav.${tab.id}`)}
      {badgeLabel && (
        <span className="absolute top-2 left-[calc(50%+6px)] size-[9px] rounded-full bg-accent ring-2 ring-card">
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
    <nav
      data-tab-bar
      aria-label={t('nav.label')}
      className="sticky bottom-0 mt-auto grid grid-cols-5 border-t border-line bg-bar px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-180"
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
  );
}

export function TabBar({ badge }: { badge?: TabBadge }) {
  return <TabBarView pathname={usePathname()} badge={badge} />;
}
