import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { ShareResult } from '@/components/ShareResult';
import type { GroupDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { playersText, shownUrl } from './group-text';
import { LinkCard } from './LinkCard';
import { useInvite } from './useInvite';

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

export function GroupView({ group }: { group: GroupDetails }) {
  return (
    <>
      <Header
        title={group.name}
        sub={playersText(group.memberCount)}
        back={backTarget('/groups')}
      />
      <main className="pb-9">
        {group.description && (
          <p className="px-4 pt-4 text-secondary wrap-anywhere whitespace-pre-line">
            {group.description}
          </p>
        )}
        <InviteToGroup group={group} />
      </main>
    </>
  );
}
