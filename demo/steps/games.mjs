import { GAMES } from '../data/games.mjs';
import { PRESENTER } from '../data/people.mjs';
import { sofiaTime } from '../lib/calendar.mjs';

export async function postGames({ players, groups }) {
  const clubs = await players.get(PRESENTER.key).get('/api/clubs');
  for (const game of GAMES) {
    await postGame(players, groups, clubs, game);
  }
  return GAMES.length;
}

async function postGame(players, groups, clubs, game) {
  const club = clubs.find((candidate) => candidate.name === game.club);
  if (!club) {
    throw new Error(`There is no club called ${game.club}`);
  }
  const body = {
    clubId: club.id,
    groupId: game.group ? groups.get(game.group).id : null,
    format: game.format,
    startsAt: sofiaTime(game.days, game.hour),
    endsAt: sofiaTime(game.days, game.hour + 1),
    levelMin: game.levels[0],
    levelMax: game.levels[1],
    courtBooked: game.courtBooked ?? false,
    note: game.note ?? null,
  };
  const posted = await players.get(game.author).post('/api/games', body, 201);
  for (const joiner of game.joiners) {
    await players.get(joiner).post(`/api/games/${posted.id}/join`);
  }
}
