import { startParts } from '@/components/games/game-text';
import { listed } from '@/components/match/status-text';
import { team } from '@/components/score/names';
import { orient } from '@/components/score/orient';
import { listMyGames, listMyMatches, type MatchDetails, type MyGame } from '@/lib/api';
import { t } from '@/lib/messages';

/** A score that waits for the player: to be answered or to be entered. */
export interface Todo {
  id: string;
  title: string;
  /** Who it was with and when. */
  line: string;
  action: string;
  href: string;
}

const lineOf = (names: string, startsAt: string): string =>
  t('myGames.line', { names, ...startParts(startsAt) });

type Answer = 'confirm' | 'settle';

function answerTitle({ source }: MatchDetails, answer: Answer) {
  if (source !== 'TOURNAMENT') {
    return answer === 'confirm' ? 'myGames.toConfirm' : 'myGames.toSettle';
  }
  return answer === 'confirm' ? 'myGames.toConfirmTournament' : 'myGames.toSettleTournament';
}

function answerTodo(match: MatchDetails, viewerId: number, answer: Answer): Todo {
  const opponents = orient(match, viewerId).sides[1].map((player) => player.displayName);
  return {
    id: `match-${match.id}`,
    title: t(answerTitle(match, answer)),
    line: lineOf(t('myGames.vs', { names: team(opponents).name }), match.playedAt),
    action: t(answer === 'confirm' ? 'myGames.confirm' : 'myGames.answer'),
    href: `/matches/${match.id}`,
  };
}

// In doubles the sides are not chosen until the score is entered.
function entryTodo(game: MyGame): Todo {
  const key = game.format === 'DOUBLES' ? 'myGames.with' : 'myGames.vs';
  return {
    id: `game-${game.id}`,
    title: t('myGames.toEnter'),
    line: lineOf(t(key, { names: listed(game.players) }), game.startsAt),
    action: t('myGames.enter'),
    href: `/games/${game.id}/score`,
  };
}

/** Answers first, since those count by themselves when left, then the scores to enter. */
export async function readTodos(viewerId: number): Promise<Todo[]> {
  const [waiting, disputed, upcoming, past] = await Promise.all([
    listMyMatches({ status: 'AWAITING_CONFIRMATION' }),
    listMyMatches({ status: 'DISPUTED' }),
    // A game that has started but not ended is still upcoming.
    listMyGames({ when: 'upcoming' }),
    listMyGames({ when: 'past' }),
  ]);
  // A game that ends between the two requests can be in both.
  const games = new Map([...upcoming.items, ...past.items].map((game) => [game.id, game]));
  return [
    ...waiting.items
      .filter((match) => match.canAnswer)
      .map((match) => answerTodo(match, viewerId, 'confirm')),
    ...disputed.items
      .filter((match) => match.canAnswerDispute)
      .map((match) => answerTodo(match, viewerId, 'settle')),
    ...[...games.values()].filter((game) => game.canEnterResult).map(entryTodo),
  ];
}
