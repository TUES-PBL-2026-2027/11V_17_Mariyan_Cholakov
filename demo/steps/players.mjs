import { PLAYERS, PRESENTER } from '../data/people.mjs';

const FIRST_ID = 1;

/** The presenter's account is made first: if it is there already, so is the rest of the demo. */
export async function createPlayers(api, password) {
  await register(api, PRESENTER, password, () => {
    throw new Error(
      `${PRESENTER.email} exists already, so this database has been filled before. ` +
        'Nothing was changed. If that run stopped half-way, or to fill it again, start from ' +
        'an empty database.',
    );
  });
  const token = await login(api, PRESENTER, password);
  await requireEmptyDatabase(api, token);
  for (const person of PLAYERS) {
    await register(api, person, password);
  }
  const districts = await api.call({ method: 'GET', path: '/api/districts', token }, 200);
  const players = new Map();
  for (const person of [PRESENTER, ...PLAYERS]) {
    players.set(person.key, await signIn(api, person, password, districts.body));
  }
  return players;
}

// The API cannot say whether there are accounts, but ids count up from 1: only the first account
// of a database gets it. So one account has to be made before this can be known.
async function requireEmptyDatabase(api, token) {
  const { body: account } = await api.call({ method: 'GET', path: '/api/me', token }, 200);
  if (account.id !== FIRST_ID) {
    throw new Error(
      [
        'This database already has accounts (or had some), so it was not filled.',
        `One account was left behind in it: ${account.email}, id ${account.id}.`,
        'Make a demo database and run the backend on it, as "Demo data" in README.md says:',
        '  docker exec deuce-db createdb -U deuce deuce_demo',
        '  DB_URL=jdbc:postgresql://localhost:5432/deuce_demo SERVER_PORT=8083 ./mvnw spring-boot:run',
      ].join('\n'),
    );
  }
}

async function register(api, person, password, onTaken) {
  const body = { email: person.email, password, displayName: person.displayName };
  const expected = onTaken ? [201, 409] : [201];
  const answer = await api.call({ method: 'POST', path: '/api/auth/register', body }, ...expected);
  if (answer.status === 409) {
    onTaken();
  }
}

async function login(api, person, password) {
  const body = { email: person.email, password };
  const answer = await api.call({ method: 'POST', path: '/api/auth/login', body }, 200);
  return answer.body.token;
}

async function signIn(api, person, password, districts) {
  const token = await login(api, person, password);
  const district = districts.find((candidate) => candidate.name === person.district);
  if (!district) {
    throw new Error(`There is no district called ${person.district}`);
  }
  const player = createSession(api, person, token);
  const profile = { ntrp: person.ntrp, birthYear: person.birthYear, districtId: district.id };
  await player.put('/api/me/profile', profile);
  const account = await player.get('/api/me');
  return Object.assign(player, { id: account.id });
}

// What one signed-in player can do: each call answers with the body.
function createSession(api, person, token) {
  async function request(method, path, body, status) {
    const answer = await api.call({ method, path, body, token }, status);
    return answer.body;
  }
  return {
    ...person,
    get: (path) => request('GET', path, undefined, 200),
    put: (path, body) => request('PUT', path, body, 200),
    post: (path, body, status = 200) => request('POST', path, body, status),
  };
}
