import { createGroup, getMe, joinGroup } from '../src/lib/api';
import { actAs, createUser, type Credentials } from './users';

interface GroupOptions {
  name: string;
  admin: string;
  members: string[];
}

/** A group with its admin and the members who have joined, in the order given. */
export async function seedGroup(baseUrl: string, { name, admin, members }: GroupOptions) {
  const owner = await createUser(baseUrl, { name: admin });
  await actAs(baseUrl, owner);
  const { id, inviteCode } = await createGroup({ name });
  const players: Credentials[] = [];
  const ids: number[] = [];
  for (const member of members) {
    const player = await createUser(baseUrl, { name: member });
    await actAs(baseUrl, player);
    await joinGroup(inviteCode);
    players.push(player);
    ids.push((await getMe()).id);
  }
  return { id, inviteCode, admin: owner, members: players, ids };
}
