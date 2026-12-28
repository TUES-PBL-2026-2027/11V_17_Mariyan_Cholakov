import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export const GROUP_TABS = ['leaderboard', 'games', 'players', 'tournaments'] as const;

export type GroupTab = (typeof GROUP_TABS)[number];

export const TAB_LABELS = {
  leaderboard: 'group.leaderboard',
  games: 'group.games',
  players: 'group.members',
  tournaments: 'group.tournaments',
} as const;

/**
 * The tab is kept in the address, so that a reload and coming back find it. It replaces the entry
 * in the history, so that Back leaves the group instead of going through its tabs.
 */
export function useGroupTab() {
  const router = useRouter();
  const pathname = usePathname();
  const asked = useSearchParams().get('tab');
  const tab: GroupTab = GROUP_TABS.find((one) => one === asked) ?? 'leaderboard';
  const setTab = (next: GroupTab) => {
    const query = next === 'leaderboard' ? '' : `?tab=${next}`;
    router.replace(`${pathname}${query}`, { scroll: false });
  };
  return { tab, setTab };
}
