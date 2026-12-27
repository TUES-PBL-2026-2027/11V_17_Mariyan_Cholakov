import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

/*
 * The one thing a test cannot do through the API: a game cannot be posted in the past. It is
 * moved there in the test database, which is named here so that no setting can point elsewhere.
 */
const CONTAINER = 'deuce-db';
const TEST_DATABASE = 'deuce_e2e';
const HOURS_BACK = 3;

const run = promisify(execFile);

/** Moves a game some hours back, so that one posted to start soon has started. */
export async function startGameEarlier(gameId: number) {
  if (!Number.isSafeInteger(gameId) || gameId <= 0) throw new Error('Not a game id');
  const back = `make_interval(hours => ${HOURS_BACK})`;
  const sql = `update game_posts set starts_at = starts_at - ${back}, ends_at = ends_at - ${back} where id = ${gameId}`;
  const psql = `psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d ${TEST_DATABASE} -c "${sql}"`;
  const { stdout } = await run('docker', ['exec', CONTAINER, 'sh', '-c', psql]);
  if (!stdout.includes('UPDATE 1')) throw new Error(`Game ${gameId} is not in the test database`);
}
