import { PRESENTER } from '../data/people.mjs';
import { postPastResult } from './history.mjs';

/** Old news is marked as read, so that what happens afterwards stands out as new. */
export function readEverything(presenter) {
  return presenter.post('/api/notifications/read-all', undefined, 204);
}

/** Yesterday's match that the presenter still has to confirm, entered by the other group's admin. */
export async function leaveScoreWaiting({ players, groups }) {
  const group = groups.get('borisova');
  await postPastResult(group, {
    format: 'SINGLES',
    side1: [group.admin],
    side2: [players.get(PRESENTER.key)],
    sets: [
      { games1: 7, games2: 6, tiebreak1: 7, tiebreak2: 4 },
      { games1: 3, games2: 6 },
      { tiebreak1: 10, tiebreak2: 8, matchTiebreak: true },
    ],
    daysAgo: 1,
    hour: 19,
  });
}
