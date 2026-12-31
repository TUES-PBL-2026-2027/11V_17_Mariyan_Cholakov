'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAccount } from '@/components/account/AccountContext';
import { Header } from '@/components/Header';
import { tabPanelProps, Tabs } from '@/components/Tabs';
import type { TournamentDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { DeleteTournament } from './DeleteTournament';
import { placedMatches } from './draw';
import { EliminationDraw } from './EliminationDraw';
import { EntrantList } from './EntrantList';
import type { CardContext } from './MatchCard';
import { NextMatch } from './NextMatch';
import { RoundRobinDraw } from './RoundRobinDraw';
import { Schedule } from './Schedule';
import { isOverDays, metaText } from './tournament-text';
import type { DeleteRefusal, Loaded, TitleProps } from './TournamentLoader';
import { YouTag } from './YouTag';

const TABS = ['draw', 'schedule', 'players'] as const;
type Tab = (typeof TABS)[number];
const LABELS = {
  draw: 'tournaments.drawTab',
  schedule: 'tournaments.scheduleTab',
  players: 'tournaments.playersTab',
} as const;
const TABS_ID = 'tournament';

/** Kept in the address, so that coming back from a match finds the same tab. */
function useTab() {
  const router = useRouter();
  const pathname = usePathname();
  const asked = useSearchParams().get('tab');
  const tab: Tab = TABS.find((one) => one === asked) ?? 'draw';
  const setTab = (next: Tab) => {
    const query = next === 'draw' ? '' : `?tab=${next}`;
    router.replace(`${pathname}${query}`, { scroll: false });
  };
  return { tab, setTab };
}

function Winner({ tournament }: { tournament: TournamentDetails }) {
  const { id } = useAccount();
  const { winner } = tournament;
  if (!winner) return null;
  return (
    <div className="mx-4 border-b border-line py-3.5">
      <span className="block text-label text-green uppercase">{t('tournaments.winner')}</span>
      <p className="flex flex-wrap items-center gap-x-2 text-section wrap-anywhere">
        {winner.displayName}
        {winner.userId === id && <YouTag />}
      </p>
    </div>
  );
}

function Panel({ tab, context, tournament }: Pick<Loaded, 'tournament'> & PanelProps) {
  if (tab === 'schedule') return <Schedule context={context} />;
  if (tab === 'players') return <EntrantList entrants={tournament.entrants} />;
  if (context.bracket.standings) return <RoundRobinDraw context={context} />;
  return <EliminationDraw context={context} />;
}

interface PanelProps {
  tab: Tab;
  context: CardContext;
}

function LiveMark() {
  return (
    <span className="flex items-center gap-1.5 text-label uppercase">
      <span aria-hidden="true" className="size-2 rounded-full bg-ink" />
      {t('tournaments.live')}
    </span>
  );
}

/** Once the draw is made. */
export function DrawnView(props: Loaded & TitleProps & DeleteRefusal) {
  const { tournament, bracket, titleRef, reload, deleteRefused, onDeleteRefused } = props;
  const { id: viewerId } = useAccount();
  const { tab, setTab } = useTab();
  const context: CardContext = {
    bracket,
    viewerId,
    tournamentId: tournament.id,
    withDay: isOverDays(bracket),
  };
  const isLive = placedMatches(bracket).some(({ match }) => match.live);
  return (
    <>
      <Header
        title={tournament.name}
        titleRef={titleRef}
        sub={<span className="tabular-nums">{metaText(tournament)}</span>}
        back={backTarget(`/groups/${tournament.groupId}?tab=tournaments`)}
        actions={isLive && <LiveMark />}
      >
        <Tabs
          id={TABS_ID}
          label={t('tournaments.sections')}
          tabs={TABS.map((value) => ({ value, label: t(LABELS[value]) }))}
          value={tab}
          onChange={setTab}
        />
      </Header>
      <main className="pb-9">
        <Winner tournament={tournament} />
        <NextMatch context={context} />
        <div {...tabPanelProps(TABS_ID, tab)}>
          <Panel {...{ tab, context, tournament }} />
        </div>
        <DeleteTournament
          {...{ tournament, reload }}
          refused={deleteRefused}
          onRefused={onDeleteRefused}
        />
      </main>
    </>
  );
}
