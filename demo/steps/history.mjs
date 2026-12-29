import { DOUBLES, SINGLES } from '../data/history.mjs';
import { sofiaTime } from '../lib/calendar.mjs';
import { drawScore, orient, playMatch } from '../lib/scores.mjs';

/** Enters the old results, oldest first: ratings move in the order the scores are confirmed. */
export async function enterHistory({ players, groups, random }) {
  const matches = [
    ...SINGLES.map((row) => singlesMatch(row, players, random)),
    ...DOUBLES.map((row) => doublesMatch(row, players, random)),
  ].sort((a, b) => b.daysAgo - a.daysAgo);
  for (const match of matches) {
    await enterPastResult(groups.get(match.group), match);
  }
  return { singles: SINGLES.length, doubles: DOUBLES.length };
}

function singlesMatch([group, first, second, daysAgo, hour], players, random) {
  const side1 = [players.get(first)];
  const side2 = [players.get(second)];
  const sets = playMatch(random, side1[0], side2[0]);
  return { group, format: 'SINGLES', side1, side2, sets, daysAgo, hour };
}

// Doubles never touch a rating, so any winner will do.
function doublesMatch([group, pair1, pair2, daysAgo, hour], players, random) {
  const side1 = pair1.map((key) => players.get(key));
  const side2 = pair2.map((key) => players.get(key));
  const sets = orient(drawScore(random, 0), random.chance(0.5));
  return { group, format: 'DOUBLES', side1, side2, sets, daysAgo, hour };
}

/** The group's admin enters a result and answers with it; it still waits to be confirmed. */
export function postPastResult(group, { format, side1, side2, sets, daysAgo, hour }) {
  const body = {
    format,
    playedAt: sofiaTime(-daysAgo, hour),
    side1: side1.map((player) => player.id),
    side2: side2.map((player) => player.id),
    sets,
  };
  return group.admin.post(`/api/groups/${group.id}/past-results`, body, 201);
}

// The side across from the admin confirms, or the losing side if the admin sat out.
async function enterPastResult(group, match) {
  const entered = await postPastResult(group, match);
  const sides = [match.side1, match.side2];
  const adminSide = sides.findIndex((side) => side.includes(group.admin));
  const vouching = adminSide === -1 ? entered.winnerSide - 1 : adminSide;
  const [confirmer] = sides[1 - vouching];
  await confirmer.post(`/api/matches/${entered.id}/confirm`);
}
