import { EmptyState } from '@/components/EmptyState';
import { GameFeed } from '@/components/games/GameFeed';
import { RankingBoard } from '@/components/rankings/RankingBoard';
import { TournamentsTab } from '@/components/tournaments/TournamentsTab';
import { t } from '@/lib/messages';
import type { GroupTab } from './group-tabs';
import { PlayersTab } from './PlayersTab';
import type { GroupState } from './useGroupState';

function NoGames() {
  return <EmptyState title={t('group.noGamesTitle')} text={t('group.noGamesText')} />;
}

/** The content of the chosen tab; each is read when it is first shown. */
export function GroupPanel({ tab, state }: { tab: GroupTab; state: GroupState }) {
  const { id } = state.group;
  if (tab === 'games') {
    return <GameFeed toRequest={() => ({ groupId: id })} empty={<NoGames />} />;
  }
  if (tab === 'players') return <PlayersTab state={state} />;
  if (tab === 'tournaments') return <TournamentsTab group={state.group} />;
  return <RankingBoard scope="group" rankingKey={id} isMember onMissing={state.reload} />;
}
