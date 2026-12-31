import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import { ApiError, listMyGames, listMyMatches, type MatchDetails, type MyGame } from '@/lib/api';
import { MyGamesScreen } from './MyGamesScreen';

// The address is what keeps the tab, so the stand-in for it has to tell the screen of changes.
const address = vi.hoisted(() => ({ query: '', listeners: new Set<() => void>() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: (href: string) => {
      address.query = href.split('?')[1] ?? '';
      address.listeners.forEach((listener) => listener());
    },
  }),
  useSearchParams: () => {
    const subscribe = (listener: () => void) => {
      address.listeners.add(listener);
      return () => address.listeners.delete(listener);
    };
    return new URLSearchParams(useSyncExternalStore(subscribe, () => address.query));
  },
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  listMyGames: vi.fn(),
  listMyMatches: vi.fn(),
}));

const ME = 1;
const person = (userId: number, displayName: string) => ({ userId, displayName });

// 17:00 UTC in November is 19:00 in Sofia.
const game = (id: number, more: Partial<MyGame> = {}): MyGame => ({
  id,
  clubId: 1,
  clubName: `Club ${id}`,
  format: 'SINGLES',
  startsAt: '2026-11-24T17:00:00Z',
  endsAt: '2026-11-24T18:00:00Z',
  courtBooked: false,
  status: 'OPEN',
  hosting: false,
  capacity: 2,
  freeSpots: 0,
  players: [person(2, 'Stefan K')],
  matchId: null,
  canEnterResult: false,
  ...more,
});

const match = (id: number, more: Partial<MatchDetails> = {}): MatchDetails => ({
  id,
  source: 'GAME',
  format: 'SINGLES',
  status: 'AWAITING_CONFIRMATION',
  playedAt: '2026-11-24T17:00:00Z',
  groupId: null,
  gamePostId: null,
  enteredBy: 2,
  side1: [person(2, 'Ivan')],
  side2: [person(ME, 'Mariyan')],
  sets: [],
  winnerSide: 1,
  confirmDeadline: '2026-11-26T17:00:00Z',
  confirmedAt: null,
  canAnswer: true,
  canAnswerDispute: false,
  dispute: null,
  ...more,
});

const page = <T,>(items: T[]) => ({ items, page: 0, size: 20, hasNext: false });

/** The games the API has, by the period it hands them out under. */
function hasGames(upcoming: MyGame[], past: MyGame[] = []) {
  vi.mocked(listMyGames).mockImplementation(async ({ when }) =>
    page(when === 'past' ? past : upcoming),
  );
}

function hasMatches(...matches: MatchDetails[]) {
  vi.mocked(listMyMatches).mockImplementation(async (query) =>
    page(matches.filter((one) => one.status === query?.status)),
  );
}

beforeAll(() => {
  // jsdom has nothing that watches what is on screen.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

beforeEach(() => {
  vi.resetAllMocks();
  address.query = '';
  hasGames([]);
  hasMatches();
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
        <MyGamesScreen />
      </PlayerProvider>,
    );
  });

const panel = () => screen.getByRole('tabpanel');
const rows = () => within(panel()).getAllByRole('listitem');
const linkOf = (row: HTMLElement) => within(row).getByRole('link');
const todos = () => screen.getByRole('heading', { name: 'Action needed' }).closest('section')!;
const todoLinks = () => within(todos()).getAllByRole('link');
const tab = (name: string) => userEvent.click(screen.getByRole('tab', { name }));

describe('the tabs', () => {
  it('start at the upcoming games and keep the other one in the address', async () => {
    hasGames([game(1)], [game(2)]);
    await show();

    expect(screen.getByRole('tab', { name: 'Upcoming' })).toHaveAttribute('aria-selected', 'true');
    expect(rows()[0]).toHaveTextContent('Club 1');

    await tab('Played');

    expect(address.query).toBe('tab=played');
    expect(rows()[0]).toHaveTextContent('Club 2');

    await tab('Upcoming');

    expect(address.query).toBe('');
  });

  it('fall back to the upcoming games for an unknown one', async () => {
    address.query = 'tab=nonsense';
    await show();

    expect(screen.getByRole('tab', { name: 'Upcoming' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('a row', () => {
  it('names its time and day in the link', async () => {
    hasGames([game(1)]);
    await show();

    expect(linkOf(rows()[0]!)).toHaveAccessibleName(/^19:00, Tue 24 Nov,\s*Club 1/);
  });

  it('leads to the match, the score form or the game', async () => {
    hasGames([], [game(1, { matchId: 7 }), game(2, { canEnterResult: true }), game(3)]);
    address.query = 'tab=played';
    await show();

    expect(rows().map((row) => linkOf(row).getAttribute('href'))).toEqual([
      '/matches/7',
      '/games/2/score',
      '/games/3',
    ]);
    expect(rows()[0]).toHaveTextContent('See score');
    expect(rows()[1]).toHaveTextContent('Enter score');
    expect(rows()[2]).not.toHaveTextContent('score');
  });

  it('says what the server says of an upcoming game', async () => {
    const others = [person(2, 'Ana'), person(3, 'Boris')];
    const doubles = { format: 'DOUBLES' as const, players: others, freeSpots: 1 };
    hasGames([
      game(1, { ...doubles, hosting: true, courtBooked: true }),
      game(2, { players: [], freeSpots: 1 }),
    ]);
    await show();

    expect(rows()[0]).toHaveTextContent(
      'Host · with Ana, Boris · Doubles · 1 spot open · Court booked',
    );
    expect(rows()[1]).toHaveTextContent('1 spot open');
    expect(rows()[1]).not.toHaveTextContent('with');
  });

  it('leaves the places and the court out once played', async () => {
    hasGames([], [game(1, { freeSpots: 1, courtBooked: true })]);
    address.query = 'tab=played';
    await show();

    expect(rows()[0]).not.toHaveTextContent('spot');
    expect(rows()[0]).not.toHaveTextContent('Court booked');
  });
});

describe('an empty list', () => {
  it('offers a game to find, and only says so for the played', async () => {
    await show();

    expect(screen.getByRole('heading', { name: 'No upcoming games' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find game' })).toHaveAttribute('href', '/games');

    await tab('Played');

    expect(screen.getByRole('heading', { name: 'No played games' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Find game' })).not.toBeInTheDocument();
  });
});

describe('what waits for the player', () => {
  it('lists scores to answer before scores to enter, on both tabs', async () => {
    const disputed = { status: 'DISPUTED' as const, canAnswer: false, canAnswerDispute: true };
    hasMatches(match(4), match(5, disputed));
    hasGames([], [game(2, { canEnterResult: true })]);
    await show();

    const hrefs = () => todoLinks().map((link) => link.getAttribute('href'));
    expect(hrefs()).toEqual(['/matches/4', '/matches/5', '/games/2/score']);
    expect(todoLinks()[0]).toHaveAccessibleName(
      /^Confirm score ?vs Ivan · Tue 24 Nov 19:00 ?Confirm$/,
    );
    expect(todos()).toHaveTextContent('Confirm score');
    expect(todos()).toHaveTextContent('Settle dispute');
    expect(todos()).toHaveTextContent('Enter score');

    await tab('Played');

    expect(hrefs()).toHaveLength(3);
  });

  it('includes a game that started and has not ended', async () => {
    hasGames([game(3, { canEnterResult: true })]);
    await show();

    expect(todoLinks()[0]).toHaveAttribute('href', '/games/3/score');
  });

  it('names everyone else in a doubles game to enter', async () => {
    const players = [person(2, 'Ana'), person(3, 'Boris'), person(4, 'Vera')];
    hasGames([], [game(1, { format: 'DOUBLES', players, canEnterResult: true })]);
    await show();

    expect(todos()).toHaveTextContent('with Ana, Boris and Vera');
  });

  it('is nothing when no score is the player’s to answer', async () => {
    hasMatches(match(4, { canAnswer: false }), match(5, { status: 'DISPUTED' }));
    await show();

    expect(screen.queryByRole('heading', { name: 'Action needed' })).not.toBeInTheDocument();
  });

  it('can be tried again after a failure, with the list still there', async () => {
    hasGames([game(1)]);
    hasMatches(match(4));
    vi.mocked(listMyMatches).mockRejectedValueOnce(new ApiError(500, {}));
    await show();

    expect(rows()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(todoLinks()).toHaveLength(1);
  });

  it('is read again when the player comes back', async () => {
    await show();
    hasMatches(match(4));

    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });

    expect(todoLinks()).toHaveLength(1);
  });
});

describe('tournament scores that wait', () => {
  it('are named as such, to confirm and to settle', async () => {
    hasMatches(
      match(1, { source: 'TOURNAMENT' }),
      match(2, {
        source: 'TOURNAMENT',
        status: 'DISPUTED',
        canAnswer: false,
        canAnswerDispute: true,
      }),
    );

    await show();

    expect(screen.getByText('Confirm tournament score')).toBeInTheDocument();
    expect(screen.getByText('Settle tournament dispute')).toBeInTheDocument();
  });
});
