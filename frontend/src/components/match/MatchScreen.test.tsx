import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  getGame,
  getMatch,
  getMatchTournament,
  type GameDetails,
  type MatchDetails,
} from '@/lib/api';
import { MatchScreen } from './MatchScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getGame: vi.fn(),
  getMatch: vi.fn(),
  getMatchTournament: vi.fn(),
  getRatingHistory: vi.fn(() => new Promise(() => {})),
}));

const player = (userId: number, displayName: string) => ({ userId, displayName });
const SENDER = 1;
const OPPONENT = 2;

const match = (more: Partial<MatchDetails> = {}): MatchDetails => ({
  id: 9,
  source: 'GAME',
  format: 'SINGLES',
  status: 'AWAITING_CONFIRMATION',
  playedAt: '2026-11-17T16:00:00Z',
  groupId: null,
  gamePostId: 5,
  enteredBy: SENDER,
  side1: [player(SENDER, 'Ana')],
  side2: [player(OPPONENT, 'Stefan')],
  sets: [
    {
      games1: 6,
      games2: 4,
      tiebreak1: null,
      tiebreak2: null,
      matchTiebreak: false,
    },
  ],
  winnerSide: 1,
  confirmDeadline: '2026-12-24T16:00:00Z',
  confirmedAt: null,
  canAnswer: false,
  canAnswerDispute: false,
  dispute: null,
  ...more,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getGame).mockResolvedValue({ clubName: 'Borovo' } as GameDetails);
  vi.mocked(getMatchTournament).mockRejectedValue(new ApiError(404, {}));
});

function show(shown: MatchDetails, viewer = SENDER, id = '9') {
  vi.mocked(getMatch).mockResolvedValue(shown);
  const account = { id: viewer, email: 'x@example.com', displayName: 'X' };
  render(
    <PlayerProvider player={{ account, profile: null }}>
      <MatchScreen id={id} />
    </PlayerProvider>,
  );
}

const WHEN = 'Thu 24 Dec at 18:00';

describe('MatchScreen', () => {
  it('shows the board, the date and the club, and who won', async () => {
    show(match());

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Tue 17 Nov · Borovo')).toBeInTheDocument();
    expect(screen.getByText('You win', { exact: false })).toHaveTextContent('You win 1–0');
  });

  it('keeps to the date when the game cannot be read', async () => {
    vi.mocked(getGame).mockRejectedValue(new ApiError(404, {}));

    show(match());

    expect(await screen.findByText('Tue 17 Nov')).toBeInTheDocument();
  });

  it.each<[string, Partial<MatchDetails>, number, string]>([
    ['its sender', {}, SENDER, `Sent to Stefan for an answer. Without one, it counts on ${WHEN}.`],
    [
      'a member of the group',
      {},
      8,
      `Waiting for Stefan to answer. If they don't, it counts on ${WHEN}.`,
    ],
    [
      'a confirmed one, to who did not play',
      { status: 'CONFIRMED' },
      8,
      'Confirmed. It counts toward ratings.',
    ],
    [
      'confirmed doubles',
      { status: 'CONFIRMED', format: 'DOUBLES' },
      SENDER,
      "Doubles don't change ratings.",
    ],
    [
      'a settled one',
      { status: 'RESOLVED' },
      SENDER,
      'A dispute was settled. This is the score that counts.',
    ],
    ['a voided one', { status: 'VOIDED' }, SENDER, "This match doesn't count."],
  ])('says where the score stands to %s', async (_, more, viewer, text) => {
    show(match(more), viewer);

    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  // A group admin added it, so only the side that lost is asked.
  it.each<[string, 1 | 2, number, string]>([
    ['its winner', 1, SENDER, 'Waiting for Stefan to answer.'],
    ['the winner on the second side', 2, OPPONENT, 'Waiting for Ana to answer.'],
    ['a member of the group', 1, 8, 'Waiting for Stefan to answer.'],
    ['the admin', 1, 7, 'Sent to Stefan for an answer.'],
  ])('says who is asked about an added result to %s', async (_, winnerSide, viewer, text) => {
    show(match({ enteredBy: 7, winnerSide }), viewer);

    expect(await screen.findByText(text, { exact: false })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirm score' })).not.toBeInTheDocument();
  });

  it.each(['DISPUTED', 'VOIDED'] as const)('names no winner when %s', async (status) => {
    show(match({ status }));
    await screen.findByRole('table');

    expect(screen.queryByText(/You win/)).not.toBeInTheDocument();
  });

  it('turns the board round for the other player', async () => {
    show(match(), OPPONENT);

    expect(await screen.findByText('Ana wins', { exact: false })).toHaveTextContent('Ana wins 1–0');
    const names = screen.getAllByRole('rowheader').map((one) => one.textContent);
    expect(names).toEqual(['You', 'Ana']);
  });

  it.each(['9', 'abc'])('knows no match "%s" of other players', async (id) => {
    vi.mocked(getMatch).mockRejectedValue(new ApiError(404, {}));
    const account = { id: 1, email: 'x@example.com', displayName: 'X' };

    render(
      <PlayerProvider player={{ account, profile: null }}>
        <MatchScreen id={id} />
      </PlayerProvider>,
    );

    expect(await screen.findByText("This match isn't available")).toBeInTheDocument();
  });

  it('can load again after a failure', async () => {
    vi.mocked(getMatch).mockRejectedValue(new ApiError(0, {}));
    const account = { id: 1, email: 'x@example.com', displayName: 'X' };

    render(
      <PlayerProvider player={{ account, profile: null }}>
        <MatchScreen id="9" />
      </PlayerProvider>,
    );

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('a tournament match', () => {
  const played = { source: 'TOURNAMENT', gamePostId: null, groupId: 3 } as const;

  it('says so under the title', async () => {
    show(match(played));

    expect(await screen.findByText('Tournament · Tue 17 Nov')).toBeInTheDocument();
  });

  it('leads back to its own tournament once it counts, not to a rematch', async () => {
    vi.mocked(getMatchTournament).mockResolvedValue({ id: 8, name: 'Winter Cup' });
    show(match({ ...played, status: 'CONFIRMED' }));

    expect(await screen.findByRole('link', { name: 'Go to Winter Cup' })).toHaveAttribute(
      'href',
      '/tournaments/8',
    );
    expect(getMatchTournament).toHaveBeenCalledWith(9);
    expect(screen.queryByRole('link', { name: 'Post a rematch' })).not.toBeInTheDocument();
  });

  it('has no link without an answer', async () => {
    vi.mocked(getMatchTournament).mockRejectedValue(new ApiError(404, {}));
    show(match({ ...played, status: 'CONFIRMED' }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /tournament|Winter Cup/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Post a rematch' })).not.toBeInTheDocument();
  });
});

describe('the link to a tournament', () => {
  it('lets a fault that is not the server saying no through', async () => {
    vi.mocked(getMatchTournament).mockRejectedValue(new TypeError('broken'));

    show(match({ source: 'TOURNAMENT', gamePostId: null }));

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('is left out when the server refuses it', async () => {
    show(match({ source: 'TOURNAMENT', gamePostId: null }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });
});
