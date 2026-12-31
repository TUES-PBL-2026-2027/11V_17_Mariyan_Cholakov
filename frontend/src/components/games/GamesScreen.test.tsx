import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  joinGame,
  getGame,
  listMyGames,
  listMyMatches,
  listGames,
  listNotifications,
  type FeedItem,
  type GameDetails,
  type MyGame,
} from '@/lib/api';
import { UnreadProvider } from '@/components/notifications/UnreadProvider';
import { GamesScreen } from './GamesScreen';

const address = vi.hoisted(() => ({ query: '' }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(address.query),
  useRouter: () => ({
    replace: (href: string) => {
      address.query = href.split('?')[1] ?? '';
    },
  }),
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  listGames: vi.fn(),
  listMyGames: vi.fn(),
  listMyMatches: vi.fn(),
  getGame: vi.fn(),
  joinGame: vi.fn(),
  listNotifications: vi.fn(),
}));

const ACCOUNT = { id: 1, email: 'ana@example.com', displayName: 'Ana' };
const PROFILE = { ntrp: 3.5, birthYear: 1990, districtId: 3, districtName: 'Lozenets' };

function game(id: number, more: Partial<FeedItem> = {}): FeedItem {
  return {
    id,
    clubId: id,
    clubName: `Club ${id}`,
    format: 'SINGLES',
    startsAt: '2030-11-25T16:00:00Z',
    endsAt: '2030-11-25T17:00:00Z',
    levelMin: 3.5,
    levelMax: 4,
    freeSpots: 1,
    capacity: 2,
    groupId: null,
    courtBooked: false,
    joined: false,
    distanceKm: 2.1,
    note: null,
    players: [{ userId: 2, displayName: 'Boris Iliev', ntrp: 3.5 }],
    ...more,
  };
}

const page = (items: FeedItem[], number = 0, hasNext = false) => ({
  items,
  page: number,
  size: 20,
  hasNext,
});
const joined = (status: GameDetails['status']) => ({ status }) as GameDetails;

beforeAll(() => {
  // jsdom has neither: modal dialogs, or anything that watches what is on screen.
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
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
  vi.mocked(listMyGames).mockResolvedValue({ items: [], page: 0, size: 20, hasNext: false });
  vi.mocked(listMyMatches).mockResolvedValue({ items: [], page: 0, size: 20, hasNext: false });
  vi.mocked(listNotifications).mockResolvedValue({
    items: [],
    page: 0,
    size: 1,
    hasNext: false,
    unreadCount: 0,
  });
});

function renderScreen() {
  const screenWith = () => (
    <PlayerProvider player={{ account: ACCOUNT, profile: PROFILE }}>
      <UnreadProvider>
        <GamesScreen />
      </UnreadProvider>
    </PlayerProvider>
  );
  const { rerender } = render(screenWith());
  return { rerender: () => rerender(screenWith()) };
}

const joinButton = (club: string) =>
  screen.getByRole('button', { name: new RegExp(`^Join ${club},`) });
const rowOf = (club: string) => screen.getByText(club).closest('li')!;
const more = () => userEvent.click(screen.getByRole('button', { name: 'Load more' }));

describe('GamesScreen', () => {
  it('groups the games by their day in Sofia', async () => {
    vi.mocked(listGames).mockResolvedValue(
      page([
        game(1),
        // Already the 26th in Sofia.
        game(2, { startsAt: '2030-11-25T22:30:00Z', format: 'DOUBLES', groupId: 3 }),
      ]),
    );
    renderScreen();

    const days = await screen.findAllByRole('region');

    expect(days).toHaveLength(2);
    expect(days[0]).toHaveTextContent('25 Nov');
    expect(days[0]).toHaveTextContent('Level: Intermediate – Skilled');
    expect(days[1]).toHaveTextContent('26 Nov');
    expect(within(days[1]!).getByRole('link')).toHaveAccessibleName(/00:30, ?Club 2/);
  });

  it('shows who is in a game, the open places and whether it fits', async () => {
    vi.mocked(listGames).mockResolvedValue(
      page([game(1, { note: 'Balls provided.', courtBooked: true })]),
    );
    renderScreen();

    await screen.findByText('Club 1');

    const card = within(rowOf('Club 1'));
    expect(card.getByText('Boris')).toBeInTheDocument();
    expect(card.getByText('Open')).toBeInTheDocument();
    expect(card.getByText('Court booked')).toBeInTheDocument();
    expect(card.getByText('Fits you')).toBeInTheDocument();
    expect(card.getByText(/Balls provided/)).toBeInTheDocument();
  });

  it('shows the game the player posted at the top, and only there', async () => {
    vi.mocked(listMyGames).mockResolvedValue({
      items: [{ id: 1, hosting: true } as MyGame, { id: 2, hosting: false } as MyGame],
      page: 0,
      size: 20,
      hasNext: false,
    });
    const posted = {
      ...game(1),
      authorId: ACCOUNT.id,
      participants: [],
      freeSpots: 0,
    } as unknown as GameDetails;
    vi.mocked(getGame).mockResolvedValue(posted);
    vi.mocked(listGames).mockResolvedValue(page([game(1), game(2)]));
    renderScreen();

    const own = await screen.findByRole('region', { name: 'Hosting' });

    expect(within(own).getByRole('link')).toHaveAccessibleName(/Club 1/);
    expect(within(own).getByText('Full')).toBeInTheDocument();
    expect(getGame).toHaveBeenCalledExactlyOnceWith(1);
    expect(await screen.findAllByRole('link', { name: /Club 1/ })).toHaveLength(1);
  });

  it('sends one join on a double press and then says You are in, with the focus', async () => {
    vi.mocked(listGames).mockResolvedValue(page([game(1)]));
    vi.mocked(joinGame).mockResolvedValue(joined('FULL'));
    renderScreen();
    await screen.findByText('Club 1');

    await userEvent.dblClick(joinButton('Club 1'));

    expect(joinGame).toHaveBeenCalledExactlyOnceWith(1);
    expect(within(rowOf('Club 1')).getByText("You're in")).toHaveFocus();
    expect(screen.queryByRole('button', { name: /^Join/ })).not.toBeInTheDocument();
  });

  it('shows why a join was refused and leaves the other games open', async () => {
    vi.mocked(listGames).mockResolvedValue(page([game(1), game(2)]));
    const detail = 'You already have a game at that time';
    vi.mocked(joinGame).mockRejectedValue(new ApiError(409, { detail }));
    renderScreen();
    await screen.findByText('Club 1');

    await userEvent.click(joinButton('Club 1'));

    expect(within(rowOf('Club 1')).getByRole('alert')).toHaveTextContent(`${detail}.`);
    expect(joinButton('Club 1')).toBeEnabled();
    expect(joinButton('Club 2')).toBeEnabled();
  });

  it.each([
    [409, 'This game is full', 'Full'],
    [409, 'This game was cancelled', 'Closed'],
    [404, 'This game does not exist', 'Closed'],
  ])('stops offering Join after a %i "%s"', async (status, detail, shown) => {
    vi.mocked(listGames).mockResolvedValue(page([game(1)]));
    vi.mocked(joinGame).mockRejectedValue(new ApiError(status, { detail }));
    renderScreen();
    await screen.findByText('Club 1');

    await userEvent.click(joinButton('Club 1'));

    expect(screen.getByText(shown)).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Join/ })).not.toBeInTheDocument();
  });

  it('adds the next page without repeating a game', async () => {
    vi.mocked(listGames)
      .mockResolvedValueOnce(page([game(1), game(2)], 0, true))
      .mockResolvedValueOnce(page([game(2), game(3)], 1));
    renderScreen();
    await screen.findByText('Club 1');

    await more();

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(listGames).toHaveBeenLastCalledWith({ page: 1 });
  });

  it('moves the focus from the button to the first game it brought', async () => {
    vi.mocked(listGames)
      .mockResolvedValueOnce(page([game(1)], 0, true))
      .mockResolvedValueOnce(page([game(2), game(3)], 1, true));
    renderScreen();
    await screen.findByText('Club 1');

    await more();

    expect(within(rowOf('Club 2')).getByRole('link')).toHaveFocus();
  });

  it('reads the last page again after a join fills a game, as the list has moved up', async () => {
    vi.mocked(listGames)
      .mockResolvedValueOnce(page([game(1)], 0, true))
      .mockResolvedValueOnce(page([game(2)], 0));
    vi.mocked(joinGame).mockResolvedValue(joined('FULL'));
    renderScreen();
    await screen.findByText('Club 1');
    await userEvent.click(joinButton('Club 1'));

    await more();

    expect(listGames).toHaveBeenLastCalledWith({ page: 0 });
    expect(screen.getByText('Club 2')).toBeVisible();
  });

  it('keeps the games when the next page fails, and can try again', async () => {
    vi.mocked(listGames)
      .mockResolvedValueOnce(page([game(1)], 0, true))
      .mockRejectedValueOnce(new ApiError(0, {}))
      .mockResolvedValueOnce(page([game(2)], 1));
    renderScreen();
    await screen.findByText('Club 1');

    await more();
    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(screen.getByText('Club 1')).toBeVisible();
    await more();

    expect(screen.getByText('Club 2')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('never shows the late answer for filters that were changed', async () => {
    let answer: (late: ReturnType<typeof page>) => void = () => {};
    vi.mocked(listGames)
      .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
      .mockResolvedValueOnce(page([game(2)]));
    const { rerender } = renderScreen();

    address.query = 'levelMin=4';
    rerender();
    await screen.findByText('Club 2');
    await act(async () => answer(page([game(1)])));

    expect(screen.queryByText('Club 1')).not.toBeInTheDocument();
    expect(listGames).toHaveBeenLastCalledWith({ levelMin: 4, levelMax: 5, page: 0 });
  });

  it('offers to post a game when there is none', async () => {
    vi.mocked(listGames).mockResolvedValue(page([]));
    renderScreen();

    expect(await screen.findByRole('heading', { name: 'No games yet' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Post a game' })).toHaveAttribute('href', '/games/new');
  });

  it('offers to clear the filters when nothing matches them', async () => {
    address.query = 'distance=10';
    vi.mocked(listGames).mockResolvedValue(page([]));
    renderScreen();
    await screen.findByRole('heading', { name: 'No games match' });

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(address.query).toBe('');
    expect(screen.getByRole('button', { name: 'Level' })).toHaveFocus();
  });
});

describe('a list left open', () => {
  // Noon in Sofia on the 25th, so both games are on a day that can be named.
  const NOON = new Date('2030-11-25T10:00:00Z');
  const tomorrows = game(2, { startsAt: '2030-11-26T16:00:00Z' });

  async function openThenReturn(later: Date) {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOON);
    address.query = 'date=week';
    vi.mocked(listGames).mockResolvedValue(page([game(1), tomorrows]));
    renderScreen();
    await screen.findByText('Club 1');
    vi.mocked(listGames).mockResolvedValue(page([tomorrows]));
    vi.setSystemTime(later);
    await act(async () => {
      fireEvent.focus(window);
      fireEvent(document, new Event('visibilitychange'));
    });
    vi.useRealTimers();
  }

  it('is read again for the new day when the player comes back', async () => {
    await openThenReturn(new Date('2030-11-26T06:00:00Z'));

    expect(screen.queryByText('Club 1')).not.toBeInTheDocument();
    expect(screen.getByRole('region')).toHaveAccessibleName(/^Today/);
    expect(listGames).toHaveBeenCalledTimes(2);
    expect(vi.mocked(listGames).mock.calls[1]![0]).toMatchObject({
      from: '2030-11-25T22:00:00.000Z',
      page: 0,
    });
  });

  it('stays as it is while the day is the same', async () => {
    await openThenReturn(new Date('2030-11-25T20:00:00Z'));

    expect(screen.getByText('Club 1')).toBeInTheDocument();
    expect(listGames).toHaveBeenCalledTimes(1);
  });
});
