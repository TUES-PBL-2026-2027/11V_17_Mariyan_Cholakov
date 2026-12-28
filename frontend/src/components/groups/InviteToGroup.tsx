import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ShareResult } from '@/components/ShareResult';
import type { GroupDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { shownUrl } from './group-text';
import { LinkCard } from './LinkCard';
import { useInvite } from './useInvite';

/** The group's invite link with the button that shares it. */
export function InviteToGroup({ group }: { group: GroupDetails }) {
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
