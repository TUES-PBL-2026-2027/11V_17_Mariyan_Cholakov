import { PRESENTER } from '../data/people.mjs';
import { dayFromToday, sofiaTime } from '../lib/calendar.mjs';
import { drawScore, playMatch } from '../lib/scores.mjs';

// A tournament cannot be drawn into the past. These two start tomorrow and their scores are entered
// at once, which counts as playing ahead of time.
const ROUND_ROBIN = {
  group: 'lozenets',
  name: 'Neighbours Round Robin',
  format: 'ROUND_ROBIN',
  startsInDays: 1,
  entrants: ['nikolay', 'ivan', 'kalina', 'petar'],
  draw: { courts: 2, firstMatchAt: '10:00', matchMinutes: 90 },
};
const ELIMINATION = {
  group: 'lozenets',
  name: 'Lozenets Cup',
  format: 'SINGLE_ELIMINATION',
  startsInDays: 1,
  entrants: ['nikolay', 'georgi', 'ivan', 'stefan', 'elena', 'petar', 'viktor', 'kalina'],
  draw: { courts: 2, firstMatchAt: '18:00', matchMinutes: 60 },
};
const OPEN = {
  group: 'borisova',
  name: 'Borisova Cup',
  format: 'SINGLE_ELIMINATION',
  startsInDays: 14,
  entrants: ['georgi', 'martin', 'dimitar', 'radoslav'],
};
const PRESENTER_NEXT = { days: 2, hour: 19 };
const FINAL = { days: 6, hour: 18 };

/** A round robin played to the end. Answers with the number of matches. */
export async function playRoundRobin(context) {
  const tournament = await drawTournament(context, ROUND_ROBIN);
  const matches = await tournament.matches();
  for (const match of matches) {
    await tournament.play(match);
  }
  return matches.length;
}

/**
 * A knockout stopped before the presenter's semifinal: the quarterfinals and the other semifinal
 * are played. Answers with the number of matches played.
 */
export async function playElimination(context) {
  const presenter = context.players.get(PRESENTER.key);
  const tournament = await drawTournament(context, ELIMINATION);
  const quarterfinals = (await tournament.matches()).filter((match) => match.round === 1);
  for (const match of quarterfinals) {
    await tournament.play(match, presenter.id);
  }

  const bracket = await tournament.bracket();
  const [, semifinals, [final]] = bracket.rounds.map((round) => round.matches);
  const next = semifinals.find((match) => match.id === bracket.myNextMatchId);
  if (!next) {
    throw new Error('The presenter should be waiting for their semifinal, but is not');
  }
  // The draw put every match on the first day; the two still waiting are spread over the week.
  await tournament.move(final, FINAL);
  await tournament.move(next, PRESENTER_NEXT);
  await tournament.play(semifinals.find((match) => match !== next));
  return quarterfinals.length + 1;
}

export async function openTournament(context) {
  await createTournament(context, OPEN);
}

async function createTournament({ players, groups }, spec) {
  const { id: groupId, admin } = groups.get(spec.group);
  const body = { name: spec.name, format: spec.format, startsOn: dayFromToday(spec.startsInDays) };
  const tournament = await admin.post(`/api/groups/${groupId}/tournaments`, body, 201);
  for (const key of spec.entrants) {
    await players.get(key).post(`/api/tournaments/${tournament.id}/entries`);
  }
  return { id: tournament.id, admin };
}

async function drawTournament(context, spec) {
  const { id, admin } = await createTournament(context, spec);
  const path = `/api/tournaments/${id}`;
  await admin.post(`${path}/draw`, spec.draw);
  const byId = new Map([...context.players.values()].map((player) => [player.id, player]));
  const table = { random: context.random, path, byId };
  const presenter = context.players.get(PRESENTER.key);

  const bracket = () => presenter.get(`${path}/bracket`);
  return {
    bracket,
    matches: async () => (await bracket()).rounds.flatMap((round) => round.matches),
    move: (match, { days, hour }) =>
      admin.put(`${path}/matches/${match.id}/slot`, {
        courtLabel: match.courtLabel,
        startsAt: sofiaTime(days, hour),
      }),
    play: (match, favouriteId) => playDrawnMatch(table, match, favouriteId),
  };
}

// The favourite, if in the match, enters the score and wins it; so no old "please confirm" is
// left for them.
async function playDrawnMatch({ random, path, byId }, match, favouriteId) {
  const drawn = [byId.get(match.player1.userId), byId.get(match.player2.userId)];
  const hasFavourite = drawn.some((player) => player.id === favouriteId);
  if (drawn[1].id === favouriteId) {
    drawn.reverse();
  }
  const [first, second] = drawn;
  const sets = hasFavourite
    ? drawScore(random, first.strength - second.strength)
    : playMatch(random, first, second);
  const entered = await first.post(`${path}/matches/${match.id}/result`, { sets }, 201);
  await second.post(`/api/matches/${entered.id}/confirm`);
}
