import type { Bracket, BracketMatch, BracketPlayer, TournamentDetails } from '@/lib/api';

/* For tests: shapes as the server sends them. */

export const player = (userId: number, displayName: string, seed = userId): BracketPlayer => ({
  userId,
  displayName,
  seed,
});

export const match = (more: Partial<BracketMatch> = {}): BracketMatch => ({
  id: 1,
  round: 1,
  position: 1,
  player1: null,
  player2: null,
  feeders: [],
  courtLabel: 'Court 1',
  startsAt: '2027-01-05T08:00:00Z',
  endsAt: '2027-01-05T09:00:00Z',
  matchId: null,
  matchStatus: null,
  sets: [],
  winnerId: null,
  walkover: false,
  live: false,
  canEnterResult: false,
  canConfirm: false,
  canGiveWalkover: false,
  canMove: false,
  canOpenScore: false,
  ...more,
});

/** Five players: seeds 1 to 3 skip the first round. */
export function fivePlayers(): Bracket {
  const later = { startsAt: '2027-01-05T09:00:00Z', endsAt: '2027-01-05T10:00:00Z' };
  return {
    rounds: [
      {
        number: 1,
        name: 'QUARTERFINALS',
        matches: [
          match({
            id: 4,
            position: 2,
            player1: player(4, 'Georgi'),
            player2: player(5, 'Deni'),
          }),
        ],
      },
      {
        number: 2,
        name: 'SEMIFINALS',
        matches: [
          match({ id: 3, round: 2, player1: player(1, 'Ana'), feeders: [4], ...later }),
          match({
            id: 2,
            round: 2,
            position: 2,
            player1: player(2, 'Boris'),
            player2: player(3, 'Vera'),
            courtLabel: 'Court 2',
            ...later,
          }),
        ],
      },
      {
        number: 3,
        name: 'FINAL',
        matches: [
          match({
            id: 1,
            round: 3,
            feeders: [3, 2],
            startsAt: '2027-01-05T10:00:00Z',
            endsAt: '2027-01-05T11:00:00Z',
          }),
        ],
      },
    ],
    standings: null,
    myNextMatchId: 3,
  };
}

export const tournament = (more: Partial<TournamentDetails> = {}): TournamentDetails => ({
  id: 8,
  name: 'Winter Cup',
  format: 'SINGLE_ELIMINATION',
  status: 'RUNNING',
  startsOn: '2027-01-05',
  entrantCount: 5,
  entered: true,
  winner: null,
  groupId: 3,
  canManage: false,
  canEnter: false,
  canDelete: false,
  full: false,
  entrants: [],
  ...more,
});
