'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Header } from '@/components/Header';
import { tabPanelProps, Tabs } from '@/components/Tabs';
import { backTarget } from '@/lib/back-target';
import { oneOf } from '@/lib/feed-filters';
import { t } from '@/lib/messages';
import { MyGamesList } from './MyGamesList';
import { TodoList } from './TodoList';

const TABS_ID = 'my-games';
const TABS = ['upcoming', 'played'] as const;

type Tab = (typeof TABS)[number];

/** The address is where the tab is kept, so that coming back to the screen finds it. */
function useTab() {
  const router = useRouter();
  // Anyone can type an address, so whatever isn't a tab is the first one.
  const tab: Tab = oneOf(TABS, useSearchParams().get('tab')) ?? 'upcoming';
  const choose = (chosen: Tab) => {
    const path = chosen === 'upcoming' ? '/me/games' : `/me/games?tab=${chosen}`;
    router.replace(path, { scroll: false });
  };
  return { tab, choose };
}

export function MyGamesScreen() {
  const { tab, choose } = useTab();
  return (
    <>
      <Header title={t('myGames.title')} back={backTarget('/me')} />
      <main className="pb-6">
        {/* Above the tabs, as it is the same whichever of them is chosen. */}
        <TodoList />
        <div className="border-b border-line px-4">
          <Tabs
            id={TABS_ID}
            label={t('myGames.tabs')}
            tabs={TABS.map((value) => ({ value, label: t(`myGames.${value}`) }))}
            value={tab}
            onChange={choose}
          />
        </div>
        <div {...tabPanelProps(TABS_ID, tab)}>
          <MyGamesList key={tab} when={tab === 'played' ? 'past' : 'upcoming'} />
        </div>
      </main>
    </>
  );
}
