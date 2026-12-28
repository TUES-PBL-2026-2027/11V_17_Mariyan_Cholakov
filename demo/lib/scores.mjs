// Sets are written from the winner's side; orient() turns them for the side that is sent first.
const games = (games1, games2) => ({ games1, games2 });
const tiebreakSet = (points) => ({ games1: 7, games2: 6, tiebreak1: 7, tiebreak2: points });
const matchTiebreak = (points1, points2) => ({
  tiebreak1: points1,
  tiebreak2: points2,
  matchTiebreak: true,
});

const COMFORTABLE = [games(6, 1), games(6, 2), games(6, 3), games(6, 4)];
// One tiebreak set in eight, so that they stay worth noticing.
const TIGHT = [
  games(6, 2), games(6, 3), games(6, 3), games(6, 4),
  games(6, 4), games(6, 4), games(7, 5), tiebreakSet(4),
];
const DECIDERS = [games(6, 2), games(6, 3), games(6, 4), games(7, 5), matchTiebreak(10, 7)];

// Levels this close play tight matches, and often three sets.
const CLOSE_GAP = 0.4;
const THREE_SETS_WHEN_CLOSE = 0.35;
const THREE_SETS_WHEN_APART = 0.1;

export function drawScore(random, gap) {
  const close = Math.abs(gap) < CLOSE_GAP;
  const table = close ? TIGHT : COMFORTABLE;
  if (!random.chance(close ? THREE_SETS_WHEN_CLOSE : THREE_SETS_WHEN_APART)) {
    return [random.pick(table), random.pick(table)];
  }
  const lost = swap(random.pick(TIGHT));
  const won = random.pick(TIGHT);
  const firstTwo = random.chance(0.5) ? [lost, won] : [won, lost];
  return [...firstTwo, random.pick(DECIDERS)];
}

export function orient(sets, winnerIsFirst) {
  return winnerIsFirst ? sets : sets.map(swap);
}

function swap(set) {
  return {
    ...set,
    games1: set.games2,
    games2: set.games1,
    tiebreak1: set.tiebreak2,
    tiebreak2: set.tiebreak1,
  };
}

// How much a difference of one NTRP level tilts the odds.
const STEEPNESS = 1.8;

/** Decides a match: the stronger player usually wins, but not always. */
export function playMatch(random, first, second) {
  const gap = first.strength - second.strength;
  const firstWins = random.chance(1 / (1 + 10 ** (-gap * STEEPNESS)));
  return orient(drawScore(random, gap), firstWins);
}
