import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { PinnedBar } from '@/components/PinnedBar';
import { ShareResult } from '@/components/ShareResult';
import { tabPanelProps, Tabs } from '@/components/Tabs';
import type { GroupDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { GROUP_TABS, TAB_LABELS, useGroupTab, type GroupTab } from './group-tabs';
import { groupSummaryText, shownUrl } from './group-text';
import { GroupDisputes } from './GroupDisputes';
import { GroupNotAvailable } from './GroupLoader';
import { GroupPanel } from './GroupPanel';
import { LinkCard } from './LinkCard';
import { useGroupState, type GroupState } from './useGroupState';
import { useInvite } from './useInvite';

const TABS_ID = 'group';

function InviteToGroup({ group }: { group: GroupDetails }) {
  const { link, result, share } = useInvite(group);
  return (
    <div className="grid gap-2 px-4 pt-4">
      <LinkCard
        action={
          <Button variant="secondary" onClick={share}>
            <Icon name="share" size="small" />
            {t('group.share')}
          </Button>
        }
      >
        <p className="font-bold">{t('group.invite')}</p>
        <p className="text-[0.8125rem] text-ink-2">{shownUrl(link)}</p>
      </LinkCard>
      <ShareResult {...result} />
    </div>
  );
}

interface HeaderProps {
  state: GroupState;
  tab: GroupTab;
  onTab: (tab: GroupTab) => void;
}

function GroupHeader({ state, tab, onTab }: HeaderProps) {
  const { group, members } = state;
  const summary = groupSummaryText(group.memberCount, members);
  return (
    <Header
      title={group.name}
      sub={<span className="wrap-anywhere">{summary}</span>}
      back={backTarget('/groups')}
    >
      <Tabs
        id={TABS_ID}
        label={t('group.sections')}
        tabs={GROUP_TABS.map((value) => ({ value, label: t(TAB_LABELS[value]) }))}
        value={tab}
        onChange={onTab}
      />
    </Header>
  );
}

export function GroupView({ group: initial }: { group: GroupDetails }) {
  const state = useGroupState(initial);
  const { tab, setTab } = useGroupTab();
  if (state.isGone) return <GroupNotAvailable />;
  const { id, description } = state.group;
  return (
    <>
      <GroupHeader state={state} tab={tab} onTab={setTab} />
      <main className="pb-9">
        {description && (
          <p className="px-4 pt-4 text-secondary wrap-anywhere whitespace-pre-line">
            {description}
          </p>
        )}
        {state.group.myRole === 'ADMIN' && <GroupDisputes groupId={id} />}
        <InviteToGroup group={state.group} />
        <div {...tabPanelProps(TABS_ID, tab)}>
          <GroupPanel tab={tab} state={state} />
        </div>
      </main>
      <PinnedBar>
        <Button href={`/games/new?group=${id}`} size="large" isPinned>
          {t('group.postGame')}
        </Button>
      </PinnedBar>
    </>
  );
}
