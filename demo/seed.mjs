// Fills a running Deuce backend with invented demo data, through its public API only.
import { PRESENTER } from './data/people.mjs';
import { createApi, UnexpectedAnswer } from './lib/api.mjs';
import { readConfig } from './lib/config.mjs';
import { createRandom } from './lib/random.mjs';
import { postGames } from './steps/games.mjs';
import { createGroups } from './steps/groups.mjs';
import { enterHistory } from './steps/history.mjs';
import { leaveScoreWaiting, readEverything } from './steps/inbox.mjs';
import { createPlayers } from './steps/players.mjs';
import { printSummary } from './steps/summary.mjs';
import { openTournament, playElimination, playRoundRobin } from './steps/tournaments.mjs';

const SEED = 4040;

async function seed() {
  const config = readConfig(process.env, process.argv.slice(2));
  const api = createApi(config.apiUrl);
  console.log(`Filling ${config.apiUrl}`);

  const players = await createPlayers(api, config.password);
  const context = { config, players, random: createRandom(SEED) };
  context.groups = await createGroups(players);
  console.log('Players and groups');

  const entered = await enterHistory(context);
  entered.singles += await playRoundRobin(context);
  console.log('Past results');

  // Everything from here on stays unread, so the order matters.
  await readEverything(players.get(PRESENTER.key));
  entered.singles += await playElimination(context);
  await openTournament(context);
  console.log('Tournaments');

  entered.games = await postGames(context);
  await leaveScoreWaiting(context);
  console.log('Upcoming games');

  await printSummary(context, entered);
}

seed().catch((error) => {
  console.error(error instanceof UnexpectedAnswer ? `Stopped.\n${error.message}` : error.message);
  process.exitCode = 1;
});
