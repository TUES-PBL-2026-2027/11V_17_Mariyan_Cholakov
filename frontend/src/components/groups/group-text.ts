import { t } from '@/lib/messages';

export function playersText(count: number): string {
  return count === 1 ? t('group.onePlayer') : t('group.players', { count });
}

/** The address a group is joined at. Only for the browser, which knows the site's own. */
export const inviteUrl = (inviteCode: string): string =>
  `${window.location.origin}/j/${inviteCode}`;

/** A link as it is read and typed, without the protocol. */
export const shownUrl = (url: string): string => url.replace(/^https?:\/\//, '');
