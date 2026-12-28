import { swapped } from '@/components/score/orient';
import type { Bracket, BracketMatch, BracketPlayer, BracketRound, SetScore } from '@/lib/api';
import { dayOf } from '@/lib/sofia-time';

/* How a drawn tournament is laid out and read. What may be done with a match the server says. */

export interface Placed {
  round: BracketRound;
  match: BracketMatch;
}

export const placedMatches = ({ rounds }: Bracket): Placed[] =>
  rounds.flatMap((round) => round.matches.map((match) => ({ round, match })));

export const findMatch = (bracket: Bracket, id: number | null): Placed | undefined =>
  placedMatches(bracket).find(({ match }) => match.id === id);

/** A place in a match: the player, or else the match that will send one. */
export interface Place {
  player: BracketPlayer | null;
  from: Placed | null;
}

/** An empty place belongs to a feeder that is not decided; both come in the order of the draw. */
export function placesOf(match: BracketMatch, bracket: Bracket): [Place, Place] {
  const pending = match.feeders
    .map((id) => findMatch(bracket, id))
    .filter((feeder): feeder is Placed => feeder !== undefined && feeder.match.winnerId === null)
    .sort((one, two) => one.match.position - two.match.position);
  const place = (player: BracketPlayer | null): Place => ({
    player,
    from: player ? null : (pending.shift() ?? null),
  });
  return [place(match.player1), place(match.player2)];
}

export const hasPlayer = ({ player1, player2 }: BracketMatch, userId: number) =>
  player1?.userId === userId || player2?.userId === userId;

export interface Sides {
  players: [BracketPlayer | null, BracketPlayer | null];
  sets: SetScore[];
}

/** The match as the viewer reads it: a player of it stands first. */
export function sidesFor(match: BracketMatch, viewerId: number): Sides {
  const { player1, player2, sets } = match;
  if (player2?.userId !== viewerId) return { players: [player1, player2], sets };
  return { players: [player2, player1], sets: sets.map(swapped) };
}

/** The rows of the draw's grid: one for each match the first round has room for. */
export const rowCount = (rounds: BracketRound[]) => 2 ** ((rounds.at(-1)?.number ?? 1) - 1);

/** Where a match stands in that grid, so that a bye leaves its gap. */
export function gridRow({ round, position }: BracketMatch) {
  const span = 2 ** (round - 1);
  return { start: (position - 1) * span + 1, span };
}

export interface Day {
  day: string;
  matches: Placed[];
}

const byTime = (one: Placed, two: Placed) =>
  Date.parse(one.match.startsAt) - Date.parse(two.match.startsAt) ||
  one.match.courtLabel.localeCompare(two.match.courtLabel, 'en', { numeric: true });

/** The matches by Sofia's days, in the order they are played. */
export function scheduleOf(bracket: Bracket): Day[] {
  const days: Day[] = [];
  for (const placed of placedMatches(bracket).sort(byTime)) {
    const day = dayOf(placed.match.startsAt);
    if (days.at(-1)?.day !== day) days.push({ day, matches: [] });
    days.at(-1)!.matches.push(placed);
  }
  return days;
}
