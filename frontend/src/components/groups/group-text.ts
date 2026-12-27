import type { Member } from '@/lib/api';
import { t } from '@/lib/messages';

export function playersText(count: number): string {
  return count === 1 ? t('group.onePlayer') : t('group.players', { count });
}

/** The address a group is joined at. Only for the browser, which knows the site's own. */
export const inviteUrl = (inviteCode: string): string =>
  `${window.location.origin}/j/${inviteCode}`;

/** A link as it is read and typed, without the protocol. */
export const shownUrl = (url: string): string => url.replace(/^https?:\/\//, '');

// More than these would push the title's line onto a third one.
const NAMED_ADMINS = 2;

/** The line under a group's name; the admins are left out until the members are known. */
export function groupSummaryText(memberCount: number, members: Member[] | null): string {
  const players = playersText(memberCount);
  const admins = (members ?? []).filter((member) => member.role === 'ADMIN');
  if (admins.length === 0) return players;
  const named = admins.slice(0, NAMED_ADMINS).map((admin) => admin.displayName);
  const names = named.join(', ');
  const count = admins.length - named.length;
  return t(admins.length === 1 ? 'group.admin' : 'group.admins', {
    players,
    names: count > 0 ? t('group.moreAdmins', { names, count }) : names,
  });
}
