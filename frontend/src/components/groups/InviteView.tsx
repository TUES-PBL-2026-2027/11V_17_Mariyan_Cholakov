import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { PinnedBar } from '@/components/PinnedBar';
import { ShareResult } from '@/components/ShareResult';
import type { GroupDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { newGroup } from '@/lib/new-group';
import { playersText, shownUrl } from './group-text';
import { LinkCard } from './LinkCard';
import { useInvite } from './useInvite';

/** Says the group was created on the first showing after that, and at no later one. */
function useIsJustCreated(id: number): boolean {
  const [isJustCreated] = useState(() => newGroup.is(id));
  useEffect(() => newGroup.forget(), []);
  return isJustCreated;
}

type Invite = ReturnType<typeof useInvite>;

function InviteLink({ link, copy }: Pick<Invite, 'link' | 'copy'>) {
  return (
    <section aria-labelledby="invite-title" className="grid gap-2.5 px-4 pt-9">
      <h2 id="invite-title" className="mb-1.5 text-section">
        {t('invite.title')}
      </h2>
      <LinkCard
        action={
          <Button variant="secondary" onClick={copy}>
            {t('invite.copy')}
          </Button>
        }
      >
        <p className="text-[1.125rem] font-bold">{shownUrl(link)}</p>
      </LinkCard>
    </section>
  );
}

type InviteBarProps = Pick<Invite, 'result' | 'share'> & { groupId: number };

/** Also says what came of copying, so that there is one answer on the screen at a time. */
function InviteBar({ groupId, result, share }: InviteBarProps) {
  return (
    <PinnedBar>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-3">
        <Button size="large" isPinned onClick={share}>
          <Icon name="share" />
          {t('invite.share')}
        </Button>
        <Button
          href={`/groups/${groupId}`}
          // So that Back from a group that was left or deleted does not come here.
          isReplace
          variant="secondary"
          size="icon"
          isPinned
          label={t('invite.open')}
        >
          <Icon name="chevron" />
        </Button>
        <ShareResult {...result} />
      </div>
    </PinnedBar>
  );
}

export function InviteView({ group }: { group: GroupDetails }) {
  const isJustCreated = useIsJustCreated(group.id);
  const { link, result, share, copy } = useInvite(group);
  return (
    <>
      <Header
        title={group.name}
        sub={
          <span className="tabular-nums">
            {isJustCreated ? t('invite.created') : playersText(group.memberCount)}
          </span>
        }
        back={backTarget('/groups')}
      />
      <main className="pb-9">
        <InviteLink link={link} copy={copy} />
      </main>
      <InviteBar groupId={group.id} result={result} share={share} />
    </>
  );
}
