import 'server-only';
import { cache } from 'react';
import { readByCode } from '@/components/share/read-by-code';
import { getPublicGroup } from '@/lib/api';
import { API_ORIGIN } from '@/lib/origins';

/** The group behind an invite link, read once for the page and its metadata. */
export const readInvitedGroup = cache((inviteCode: string) =>
  readByCode('group', inviteCode, () => getPublicGroup(inviteCode, API_ORIGIN)),
);
