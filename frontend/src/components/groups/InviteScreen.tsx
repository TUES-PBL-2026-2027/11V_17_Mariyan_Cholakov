'use client';

import { GroupLoader } from './GroupLoader';
import { InviteView } from './InviteView';

export function InviteScreen({ id }: { id: string }) {
  return <GroupLoader id={id}>{(group) => <InviteView group={group} />}</GroupLoader>;
}
