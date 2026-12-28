'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Header } from '@/components/Header';
import { tabPanelProps, Tabs } from '@/components/Tabs';
import { t } from '@/lib/messages';
import {
  RANKING_TABS,
  rankingQuery,
  readRankingFilters,
  type RankingFilters,
} from '@/lib/ranking-filters';
import { CityRanking } from './CityRanking';
import { DistrictRanking } from './DistrictRanking';
import { GroupRanking } from './GroupRanking';

const TABS_ID = 'rankings';

type Change = (change: Partial<RankingFilters>) => void;

/** The address is where the filters are kept, so that coming back to the screen finds them. */
function useFilters() {
  const router = useRouter();
  const filters = readRankingFilters(useSearchParams());
  const change: Change = (changed) => {
    const query = rankingQuery({ ...filters, ...changed });
    router.replace(query ? `/rankings?${query}` : '/rankings', { scroll: false });
  };
  return { filters, change };
}

function Panel({ filters, change }: { filters: RankingFilters; change: Change }) {
  const { tab, age, district, group } = filters;
  if (tab === 'district') {
    return <DistrictRanking chosenId={district} onChoose={(id) => change({ district: id })} />;
  }
  if (tab === 'group') {
    return <GroupRanking chosenId={group} onChoose={(id) => change({ group: id })} />;
  }
  return <CityRanking age={age} onChoose={(chosen) => change({ age: chosen })} />;
}

export function RankingsScreen() {
  const { filters, change } = useFilters();
  return (
    <>
      <Header title={t('ranking.title')}>
        <Tabs
          id={TABS_ID}
          label={t('ranking.scopes')}
          tabs={RANKING_TABS.map((value) => ({ value, label: t(`ranking.${value}`) }))}
          value={filters.tab}
          onChange={(tab) => change({ tab })}
        />
      </Header>
      <main className="pb-6">
        <div {...tabPanelProps(TABS_ID, filters.tab)}>
          <Panel filters={filters} change={change} />
        </div>
      </main>
    </>
  );
}
