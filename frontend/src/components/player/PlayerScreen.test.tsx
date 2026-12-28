import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  getPlayer,
  getRatingHistory,
  type HeadToHead,
  type HeadToHeadMatch,
  type PlayerPage,
  type RatingHistory,
} from '@/lib/api';
import { PlayerScreen } from './PlayerScreen';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getPlayer: vi.fn(),
  getRatingHistory: vi.fn(),
}));

const ME = 1;
const RIVAL = 2;

/** A match the reader won, unless said otherwise. */
const match = (matchId: number, won = true): HeadToHeadMatch => ({
  matchId,
  playedAt: `2026-11-${10 + matchId}T16:00:00Z`,
  sets: [{ games1: 6, games2: 4, tiebreak1: null, tiebreak2: null, matchTiebreak: false }],
  won,
});

const record = (wins: number, losses: number): HeadToHead => ({
  wins,
  losses,
  matches: Array.from({ length: Math.min(wins + losses, 5) }, (_, index) =>
    match(index + 1, index < wins),
  ),
});

const player = (more: Partial<PlayerPage> = {}): PlayerPage => ({
  id: RIVAL,
  displayName: 'Nikolay',
  ntrp: 3.5,
  districtName: 'Lozenets',
  reliability: 98,
  rating: 1711.6,
  provisional: false,
  ratedMatches: 12,
  levelProgress: { level: 4, nextLevel: 4.5, percent: 20 },
  unagreedMatches: 0,
  headToHead: record(2, 1),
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
  rating: 1642,
  deviation: 90,
  ratedMatches: entries.length,
  provisional: false,
  entries,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getPlayer).mockResolvedValue(player());
  vi.mocked(getRatingHistory).mockResolvedValue(history());
});

const show = (id = String(RIVAL)) =>
  act(async () => {
    const account = { id: ME, email: 'x@example.com', displayName: 'Mariyan' };
    const profile = {
      ntrp: 3.5,
      birthYear: 1990,
      districtId: 1,
      districtName: 'Lozenets',
      reliability: 100,
    };
    render(
      <PlayerProvider player={{ account, profile }}>
        <PlayerScreen id={id} />
      </PlayerProvider>,
    );
  });

const versus = () => screen.getByRole('region', { name: 'You vs Nikolay' });
const rows = () => within(versus()).getAllByRole('listitem');
const stats = () =>
  screen.getAllByRole('term').map((term) => `${term.textContent} ${term.nextSibling!.textContent}`);

describe('another player', () => {
  it('is named, with their district, rating, level and reliability', async () => {
    await show();

    expect(getPlayer).toHaveBeenCalledWith(RIVAL);
    expect(screen.getByRole('heading', { level: 1, name: 'Nikolay' })).toBeInTheDocument();
    expect(screen.getByText('Lozenets')).toBeInTheDocument();
    expect(stats()).toEqual(['Rating 1712', 'NTRP 4.0', 'Reliable 98%']);
  });

  it('who is provisional says so, and has the level they picked', async () => {
    const beginner = player({ provisional: true, levelProgress: null });
    vi.mocked(getPlayer).mockResolvedValue(beginner);

    await show();

    expect(screen.getByText('Lozenets · Provisional')).toBeInTheDocument();
    expect(stats()).toContain('NTRP 3.5');
  });

  it.each([
    [1, '1 match without an agreed score'],
    [3, '3 matches without an agreed score'],
  ])('has %i unagreed', async (unagreedMatches, text) => {
    vi.mocked(getPlayer).mockResolvedValue(player({ unagreedMatches }));

    await show();

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('has no line about unagreed matches when there are none', async () => {
    await show();

    expect(screen.queryByText(/without an agreed score/)).not.toBeInTheDocument();
  });

  it('can be answered with a game of one’s own', async () => {
    await show();

    expect(screen.getByRole('link', { name: 'Post a game' })).toHaveAttribute('href', '/games/new');
  });
});

describe('the head-to-head', () => {
  it.each([
    [2, 1, '2 – 1', 'You lead 2 to 1'],
    [1, 3, '1 – 3', 'Nikolay leads 3 to 1'],
    [2, 2, '2 – 2', 'Level at 2 all'],
    [3, 0, '3 – 0', 'You lead 3 to 0'],
    [0, 2, '0 – 2', 'Nikolay leads 2 to 0'],
  ])('says who is ahead at %i to %i', async (wins, losses, score, label) => {
    vi.mocked(getPlayer).mockResolvedValue(player({ headToHead: record(wins, losses) }));

    await show();

    expect(within(versus()).getByText(score)).toBeInTheDocument();
    const bar = within(versus()).getByRole('img', { name: label });
    expect(bar.children).toHaveLength([wins, losses].filter(Boolean).length);
  });

  it('lists each match with its result, date, score and link', async () => {
    await show();

    expect(rows()).toHaveLength(3);
    expect(within(rows()[0]!).getByText('Won')).toBeInTheDocument();
    expect(within(rows()[2]!).getByText('Lost')).toBeInTheDocument();
    expect(rows()[0]!.textContent!.replaceAll('\u2060', '')).toContain('11 Nov6–4');
    expect(within(rows()[0]!).getByRole('link')).toHaveAttribute('href', '/matches/1');
  });

  it('says it lists only the latest when there were more', async () => {
    vi.mocked(getPlayer).mockResolvedValue(player({ headToHead: record(4, 3) }));

    await show();

    expect(screen.getByText('Latest 5 matches')).toBeInTheDocument();
  });

  it('says nothing of the latest when all are listed', async () => {
    vi.mocked(getPlayer).mockResolvedValue(player({ headToHead: record(3, 2) }));

    await show();

    expect(screen.queryByText(/^Latest/)).not.toBeInTheDocument();
  });

  it('is one line for two who have not played', async () => {
    vi.mocked(getPlayer).mockResolvedValue(player({ headToHead: record(0, 0) }));

    await show();

    expect(screen.getByText("You haven't played each other yet.")).toBeInTheDocument();
    expect(within(versus()).queryByRole('img')).not.toBeInTheDocument();
    expect(within(versus()).queryByRole('list')).not.toBeInTheDocument();
  });
});

describe('the reader’s rating changes', () => {
  const change = (row: number) => within(rows()[row]!).getByText(/^rating change/).parentElement!;

  it('are those of their own history', async () => {
    vi.mocked(getRatingHistory).mockResolvedValue(history([entry(2, -5), entry(1, 12)]));

    await show();

    expect(getRatingHistory).toHaveBeenCalledWith(ME);
    expect(change(0)).toHaveTextContent('rating change +12');
    expect(change(1)).toHaveTextContent('rating change −5');
    expect(rows()[2]).not.toHaveTextContent('rating change');
  });

  it('have the plate on the newest rated match only', async () => {
    vi.mocked(getRatingHistory).mockResolvedValue(history([entry(2, -5), entry(1, 12)]));

    await show();

    expect(change(0)).toHaveClass('bg-accent');
    expect(change(1)).not.toHaveClass('bg-accent');
    expect(change(1)).not.toHaveClass('ring-accent');
  });

  it('are all quiet when the newest was against someone else', async () => {
    vi.mocked(getRatingHistory).mockResolvedValue(history([entry(1, 12), entry(99, 8)]));

    await show();

    expect(change(0)).not.toHaveClass('bg-accent');
  });

  it('are left out when the history can’t be read', async () => {
    vi.mocked(getRatingHistory).mockRejectedValue(new ApiError(500, {}));

    await show();

    expect(rows()).toHaveLength(3);
    expect(versus()).not.toHaveTextContent('rating change');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });
});

describe('a player who can’t be shown', () => {
  const missing = () => screen.getByRole('heading', { name: "This player isn't available" });

  it('is one the server does not have', async () => {
    vi.mocked(getPlayer).mockRejectedValue(new ApiError(404, {}));

    await show();

    expect(missing()).toBeInTheDocument();
    expect(screen.getByText(/not have finished setting up/)).toBeInTheDocument();
  });

  it('is an address that is no id, which is never asked for', async () => {
    await show('nikolay');

    expect(missing()).toBeInTheDocument();
    expect(getPlayer).not.toHaveBeenCalled();
  });

  it('is asked for again after a failure', async () => {
    vi.mocked(getPlayer).mockRejectedValueOnce(new ApiError(500, {}));
    await show();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Nikolay' })).toBeInTheDocument();
  });
});

describe('the reader’s own id', () => {
  it('leads to Me without asking for anything', async () => {
    await show(String(ME));

    expect(router.replace).toHaveBeenCalledWith('/me');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(getPlayer).not.toHaveBeenCalled();
    expect(getRatingHistory).not.toHaveBeenCalled();
  });
});
