'use client';

import { GroupLoader } from './GroupLoader';
import { GroupView } from './GroupView';

export function GroupScreen({ id }: { id: string }) {
  return <GroupLoader id={id}>{(group) => <GroupView group={group} />}</GroupLoader>;
}
