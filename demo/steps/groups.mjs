import { GROUPS } from '../data/people.mjs';

export async function createGroups(players) {
  const groups = new Map();
  for (const spec of GROUPS) {
    groups.set(spec.key, await createGroup(players, spec));
  }
  return groups;
}

async function createGroup(players, { key, name, description, admin, members }) {
  const owner = players.get(admin);
  const group = await owner.post('/api/groups', { name, description }, 201);
  for (const member of members) {
    await players.get(member).post(`/api/groups/join/${group.inviteCode}`);
  }
  return { key, name, id: group.id, inviteCode: group.inviteCode, admin: owner, members };
}
