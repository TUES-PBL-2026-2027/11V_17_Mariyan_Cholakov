import { PRESENTER } from '../data/people.mjs';

const PAGE = 'size=50';

/** Reads back what the presenter will see, so the numbers come from the app and not the script. */
export async function printSummary({ config, players, groups }, entered) {
  const presenter = players.get(PRESENTER.key);
  const seen = await readScreens(presenter);
  const lively = groups.get('lozenets');
  const lines = [
    '',
    'Demo data is ready.',
    `Sign in as ${presenter.email} with the password from DEMO_PASSWORD.`,
    '',
    `Created: ${players.size} players, ${groups.size} groups, ${entered.games} upcoming games, ` +
      `${seen.tournaments.length} tournaments, ${entered.singles} confirmed singles and ${entered.doubles} doubles results, ` +
      '1 score waiting.',
    '',
    'What the presenter sees:',
    `  open games in the feed     ${seen.feed}`,
    `  own upcoming games         ${seen.upcoming}`,
    `  groups                     ${seen.groups}`,
    `  matches                    ${seen.matches} (${seen.toConfirm} to confirm)`,
    `  unread notifications       ${seen.unread}`,
    `  ranked players in Sofia    ${seen.ranked} (presenter is number ${seen.position})`,
    `  rating                     ${seen.rating}`,
    `  tournaments                ${seen.tournaments.join(', ')}`,
    '',
    `Join "${lively.name}" with another account: ${config.webUrl}/j/${lively.inviteCode}`,
    `Invite code: ${lively.inviteCode}`,
  ];
  console.log(lines.join('\n'));
}

async function readScreens(presenter) {
  const feed = await presenter.get(`/api/games?${PAGE}`);
  const upcoming = await presenter.get(`/api/me/games?when=upcoming&${PAGE}`);
  const groups = await presenter.get('/api/me/groups');
  const matches = await presenter.get(`/api/me/matches?${PAGE}`);
  const waiting = await presenter.get(`/api/me/matches?status=AWAITING_CONFIRMATION&${PAGE}`);
  const notifications = await presenter.get('/api/notifications');
  const rankings = await presenter.get(`/api/rankings?scope=city&${PAGE}`);
  const page = await presenter.get(`/api/players/${presenter.id}`);
  const tournaments = [];
  for (const group of groups) {
    tournaments.push(...(await presenter.get(`/api/groups/${group.id}/tournaments`)));
  }
  return {
    feed: feed.items.length,
    upcoming: upcoming.items.length,
    groups: groups.map((group) => `${group.name} (${group.role}, ${group.memberCount})`).join(', '),
    matches: matches.items.length,
    toConfirm: waiting.items.filter((match) => match.canAnswer).length,
    unread: notifications.unreadCount,
    ranked: rankings.entries.length,
    position: rankings.me?.position ?? 'not ranked',
    rating: page.rating?.rating ?? JSON.stringify(page.rating),
    tournaments: tournaments.map((t) => `${t.name} (${t.status.toLowerCase()})`),
  };
}
