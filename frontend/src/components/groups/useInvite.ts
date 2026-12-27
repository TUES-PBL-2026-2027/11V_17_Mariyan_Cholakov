import type { GroupDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { useShareLink } from '@/lib/useShareLink';
import { inviteUrl } from './group-text';

/** A group's invite link and the ways of passing it on, each with what came of it. */
export function useInvite({ name, inviteCode }: GroupDetails) {
  const link = inviteUrl(inviteCode);
  const { outcome, url, share, copy } = useShareLink();
  return {
    link,
    result: { outcome, url },
    share: () => void share({ text: t('group.shareText', { name }), url: link }),
    copy: () => void copy(link),
  };
}
