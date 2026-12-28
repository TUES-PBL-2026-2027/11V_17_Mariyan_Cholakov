import { toColumn } from '@/components/score/board';
import type {
  Bracket,
  BracketRound,
  TournamentFormat,
  TournamentStatus,
  TournamentSummary,
  SetScore,
} from '@/lib/api';
import { t } from '@/lib/messages';
import { dateText, dayOf, shortWeekday, timeText } from '@/lib/sofia-time';
import type { Place, Placed } from './draw';

const FORMATS = {
  SINGLE_ELIMINATION: 'tournaments.singleElimination',
  ROUND_ROBIN: 'tournaments.roundRobin',
} as const;

const STATUSES = {
  OPEN: 'tournaments.statusOpen',
  RUNNING: 'tournaments.statusRunning',
  FINISHED: 'tournaments.statusFinished',
} as const;

export const formatText = (format: TournamentFormat) => t(FORMATS[format]);

export const statusText = (status: TournamentStatus) => t(STATUSES[status]);

export function playersText(count: number): string {
  return count === 1 ? t('tournaments.onePlayer') : t('tournaments.players', { count });
}

/** `startsOn` is a day with no time, so it is never read as a moment. */
export function dayText(day: string): string {
  return t('tournaments.dayTitle', { weekday: shortWeekday(day), date: dateText(day) });
}

export function metaText({ format, startsOn, entrantCount }: TournamentSummary): string {
  const players = playersText(entrantCount);
  return t('tournaments.meta', { format: formatText(format), date: dayText(startsOn), players });
}

export function roundTitle({ name, number }: BracketRound): string {
  if (name === 'FINAL') return t('tournaments.final');
  if (name === 'SEMIFINALS') return t('tournaments.semifinals');
  if (name === 'QUARTERFINALS') return t('tournaments.quarterfinals');
  return t('tournaments.round', { number });
}

/** One match by name. In a round robin only the round has one. */
export function matchTitle({ round, match }: Placed, bracket: Bracket): string {
  const number = match.position;
  if (bracket.standings) return t('tournaments.round', { number: round.number });
  if (round.name === 'FINAL') return t('tournaments.final');
  if (round.name === 'SEMIFINALS') return t('tournaments.semifinal', { number });
  if (round.name === 'QUARTERFINALS') return t('tournaments.quarterfinal', { number });
  return t('tournaments.roundMatch', { round: round.number, number });
}

/** The player's name, or who will stand there. */
export function placeName({ player, from }: Place, bracket: Bracket): string {
  if (player) return player.displayName;
  if (!from) return '';
  const { player1, player2 } = from.match;
  const known = player1 && player2;
  const match = known
    ? t('tournaments.pair', { first: player1.displayName, second: player2.displayName })
    : matchTitle(from, bracket);
  return t('tournaments.winnerOf', { match });
}

/** One side's numbers, a set after another, with the tiebreak points of its loser. */
export const sideCells = (sets: readonly SetScore[], side: 0 | 1) =>
  sets.map((set) => toColumn(set).cells[side]);

function setText(set: SetScore): string {
  const [first, second] = toColumn(set).cells;
  const score = `${first.value}–${second.value}`;
  const points = first.tiebreak ?? second.tiebreak;
  return points === null ? score : t('tournaments.tiebreakSet', { score, points });
}

/** The score as it is read out. */
export const spokenScore = (sets: readonly SetScore[]) => sets.map(setText).join(', ');

/** Whether the draw goes over more than one day, so that a time alone would not do. */
export function isOverDays({ rounds }: Bracket): boolean {
  const days = rounds.flatMap((round) => round.matches.map((match) => dayOf(match.startsAt)));
  return new Set(days).size > 1;
}

export function whenText(startsAt: string, withDay: boolean): string {
  const time = timeText(startsAt);
  if (!withDay) return time;
  return t('tournaments.when', { weekday: shortWeekday(dayOf(startsAt)), time });
}
