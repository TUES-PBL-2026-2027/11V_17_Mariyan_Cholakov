import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  getPlayer,
  getRankings,
  getRatingHistory,
  listMyMatches,
  type MatchDetails,
  type PlayerPage,
  type RatingHistory,
  type SetScore,
} from '@/lib/api';
import { MeScreen } from './MeScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getPlayer: vi.fn(),
  getRankings: vi.fn(),
  getRatingHistory: vi.fn(),
  listMyMatches: vi.fn(),
}));

const ME = 1;
const person = (userId: number, displayName: string) => ({ userId, displayName });

const player = (more: Partial<PlayerPage> = {}): PlayerPage => ({
  id: ME,
  displayName: 'Mariyan',
  ntrp: 3.5,
  districtName: 'Lozenets',
  rating: 1641.6,
  provisional: false,
  ratedMatches: 22,
  levelProgress: { level: 4, nextLevel: 4.5, percent: 70 },
  unagreedMatches: 0,
  headToHead: null,
  ...more,
});
const beginner = player({
  rating: 1500,
  provisional: true,
  ratedMatches: 2,
  levelProgress: null,
});

const set = (games1: number, games2: number): SetScore => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
});

/** Won by the reader as the first side, unless said otherwise. */
const match = (id: number, more: Partial<MatchDetails> = {}): MatchDetails => ({
  id,
  source: 'GAME',
  format: 'SINGLES',
  status: 'CONFIRMED',
  playedAt: `2026-11-${10 + id}T16:00:00Z`,
  groupId: null,
  gamePostId: null,
  enteredBy: ME,
  side1: [person(ME, 'Mariyan')],
  side2: [person(2, `Rival ${id}`)],
  sets: [set(6, 4)],
  winnerSide: 1,
  confirmDeadline: '2026-12-24T16:00:00Z',
  confirmedAt: null,
  canAnswer: false,
  canAnswerDispute: false,
  dispute: null,
  ...more,
});

const entry = (matchId: number, change: number) => ({
  matchId,
  ratingBefore: 1600,
  ratingAfter: 1600 + change,
  change,
  ratedAt: '2026-11-18T10:00:00Z',
});
const history = (entries: RatingHistory['entries'] = []): RatingHistory => ({
  rating: 1641.6,
  deviation: 90,
  ratedMatches: entries.length,
  provisional: false,
  entries,
});
const ranking = {
  entries: [],
  me: { position: 37, userId: ME, displayName: 'Mariyan', rating: 1641.6 },
  page: 0,
  size: 1,
};

/** The matches the API has, which it hands out one status at a time. */
function has(...matches: MatchDetails[]) {
  vi.mocked(listMyMatches).mockImplementation(async (query) => ({
    items: matches.filter((one) => one.status === query?.status),
    page: 0,
    size: 5,
    hasNext: false,
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getPlayer).mockResolvedValue(player());
  vi.mocked(getRankings).mockResolvedValue(ranking);
  vi.mocked(getRatingHistory).mockResolvedValue(history());
  has();
});

const show = () =>
  act(async () => {
    const account = { id: ME, email: 'x@example.com', displayName: 'Mariyan' };
    const profile = {
      ntrp: 3.5,
      birthYear: 1990,
      districtId: 1,
      districtName: 'Lozenets',
    };
    render(
      <PlayerProvider player={{ account, profile }}>
        <MeScreen />
      </PlayerProvider>,
    );
  });

const recent = () => screen.getByRole('heading', { name: 'Recent matches' }).closest('section')!;
const rows = () => within(recent()).getAllByRole('listitem');
/** The score without the joiners that keep a set on one line. */
const textOf = (row: HTMLElement) => row.textContent!.replaceAll('\u2060', '');

describe('a ranked player', () => {
  it('reads their rating, level, ring and rank', async () => {
    await show();

    expect(getPlayer).toHaveBeenCalledWith(ME);
    expect(screen.getByText('Lozenets · #37 in Sofia')).toBeInTheDocument();
    expect(screen.getByText('1642')).toBeInTheDocument();
    expect(screen.getByText('Skilled')).toBeInTheDocument();
    expect(screen.getByText('22 rated matches')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: '70 percent of the way to Advanced' }),
    ).toHaveTextContent('70%');
    expect(screen.getByText('to Advanced')).toBeInTheDocument();
  });

  it('has a full ring at the top level', async () => {
    const levelProgress = { level: 5, nextLevel: null, percent: 100 };
    vi.mocked(getPlayer).mockResolvedValue(player({ levelProgress, ratedMatches: 1 }));

    await show();

    const ring = screen.getByRole('img', { name: 'Top level, Expert' });
    expect(ring).toHaveTextContent('Toplevel');
    expect(screen.queryByText(/^to /)).not.toBeInTheDocument();
    expect(screen.getByText('1 rated match')).toBeInTheDocument();
  });

  it.each([
    [1, '1 unagreed'],
    [2, '2 unagreed'],
  ])('is told of %i unagreed', async (unagreedMatches, text) => {
    vi.mocked(getPlayer).mockResolvedValue(player({ unagreedMatches }));

    await show();

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('is told of no unagreed matches when there are none', async () => {
    await show();

    expect(screen.queryByText(/unagreed/)).not.toBeInTheDocument();
  });
});

describe('a provisional player', () => {
  it('sees their progress, and neither a rank nor a ring', async () => {
    vi.mocked(getPlayer).mockResolvedValue(beginner);

    await show();

    expect(screen.getByText('Lozenets · Provisional')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 of 3 rated matches' })).toBeInTheDocument();
    expect(screen.getByText('2/3 matches to rank')).toBeInTheDocument();
    expect(screen.queryByText(/in Sofia/)).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /percent of the way/ })).not.toBeInTheDocument();
  });
});

describe('recent matches', () => {
  it('are read from the reader’s side when they are the second one', async () => {
    const sides = { side1: [person(2, 'Ivan')], side2: [person(ME, 'Mariyan')] };
    has(match(1, { ...sides, sets: [set(3, 6)], winnerSide: 2 }));

    await show();

    expect(textOf(rows()[0]!)).toContain('Ivan6–3');
    expect(within(rows()[0]!).getByText('Won')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Won' })).toBeInTheDocument();
    expect(within(rows()[0]!).getByRole('link')).toHaveAttribute('href', '/matches/1');
  });

  it('merge both statuses that count, newest first, and keep five', async () => {
    const resolved = (id: number) => match(id, { status: 'RESOLVED', winnerSide: 2 });
    has(match(1), resolved(2), match(3), resolved(4), match(5), match(6));

    await show();

    expect(rows().map((row) => /Rival \d/.exec(row.textContent!)![0])).toEqual(
      [6, 5, 4, 3, 2].map((id) => `Rival ${id}`),
    );
    expect(screen.getByRole('img', { name: 'Won, won, lost, won, lost' })).toBeInTheDocument();
    expect(listMyMatches).toHaveBeenCalledWith({ status: 'CONFIRMED', size: 5 });
    expect(listMyMatches).toHaveBeenCalledWith({ status: 'RESOLVED', size: 5 });
  });

  it('show the change of each, a win that lost points still as a win', async () => {
    has(match(1), match(2));
    vi.mocked(getRatingHistory).mockResolvedValue(history([entry(1, 12), entry(2, -3)]));

    await show();

    expect(within(rows()[0]!).getByText('Won')).toBeInTheDocument();
    expect(within(rows()[0]!).getByText('rating change −3')).toBeInTheDocument();
    expect(within(rows()[1]!).getByText('rating change +12')).toBeInTheDocument();
  });

  it('say Doubles where there is no change to show', async () => {
    const pair = [person(2, 'Ivan'), person(3, 'Vera')];
    has(match(1, { format: 'DOUBLES', side2: pair }));

    await show();

    expect(rows()[0]).toHaveTextContent('Ivan & Vera');
    expect(rows()[0]).toHaveTextContent('Doubles');
    expect(rows()[0]).not.toHaveTextContent('rating change');
  });

  it('offer to find a game when there are none', async () => {
    await show();

    expect(screen.getByRole('heading', { name: 'No matches yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find game' })).toHaveAttribute('href', '/games');
    expect(screen.queryByText(/^Last/)).not.toBeInTheDocument();
  });
});

describe('a request that fails', () => {
  const failure = new ApiError(500, {});

  it('leaves the matches without changes, and can be tried again', async () => {
    has(match(1));
    vi.mocked(getRatingHistory).mockRejectedValueOnce(failure);

    await show();

    expect(screen.getByText('1642')).toBeInTheDocument();
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).not.toHaveTextContent('rating change');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(getRatingHistory).toHaveBeenCalledTimes(2);
  });

  it('costs only the rating when it is the player', async () => {
    has(match(1));
    vi.mocked(getPlayer).mockRejectedValueOnce(failure);

    await show();

    expect(screen.getByRole('heading', { level: 1, name: 'Mariyan' })).toBeInTheDocument();
    expect(screen.getByText('Lozenets')).toBeInTheDocument();
    expect(screen.queryByText('1642')).not.toBeInTheDocument();
    expect(rows()).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(1);
  });

  it('leaves out a rank that can’t be read', async () => {
    vi.mocked(getRankings).mockRejectedValue(failure);

    await show();

    expect(screen.getByText('Lozenets')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('never hides the way to the player’s games', async () => {
    vi.mocked(getPlayer).mockRejectedValue(failure);
    vi.mocked(listMyMatches).mockRejectedValue(failure);

    await show();

    expect(screen.getByRole('link', { name: 'My games' })).toHaveAttribute('href', '/me/games');
  });

  it('costs only the matches when it is one of their lists', async () => {
    vi.mocked(listMyMatches).mockRejectedValue(failure);

    await show();

    expect(screen.getByText('1642')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Recent matches' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(1);
  });
});

describe('a tournament match among the recent ones', () => {
  it('is marked as one', async () => {
    has(match(1), match(2, { source: 'TOURNAMENT' }));

    await show();

    const [newer, older] = rows();
    expect(newer).toHaveTextContent('Tournament');
    expect(older).not.toHaveTextContent('Tournament');
  });
});
