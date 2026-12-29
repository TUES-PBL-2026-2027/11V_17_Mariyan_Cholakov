import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  cancelGame,
  getGame,
  getGameResult,
  joinGame,
  leaveGame,
  listClubs,
  setCourtBooked,
  type GameDetails,
  type Player,
} from '@/lib/api';
import { GameScreen } from './GameScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getGame: vi.fn(),
  getGameResult: vi.fn(),
  joinGame: vi.fn(),
  leaveGame: vi.fn(),
  cancelGame: vi.fn(),
  listClubs: vi.fn(),
  setCourtBooked: vi.fn(),
}));

const ME = 1;
const HOUR = 3_600_000;
const ACCOUNT = { id: ME, email: 'ana@example.com', displayName: 'Ana' };
const PROFILE = {
  ntrp: 4,
  birthYear: 1990,
  districtId: 2,
  districtName: 'Лозенец',
};
const CLUB = {
  id: 7,
  name: 'Borovo',
  address: 'Borovo 1',
  clickplayUrl: null,
  websiteUrl: null,
  districtId: 2,
};

function player(userId: number, more: Partial<Player> = {}): Player {
  return {
    userId,
    displayName: userId === ME ? 'Ana' : `Player ${userId}`,
    ntrp: 4,
    rating: 1655.4,
    provisional: false,
    ...more,
  };
}

const inHours = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();
const HOST = player(2);

function game(more: Partial<GameDetails> = {}): GameDetails {
  const participants = more.participants ?? [HOST];
  return {
    id: 5,
    authorId: HOST.userId,
    groupId: null,
    clubId: CLUB.id,
    clubName: CLUB.name,
    format: 'SINGLES',
    startsAt: inHours(72),
    endsAt: inHours(73),
    levelMin: 3.5,
    levelMax: 4,
    status: 'OPEN',
    courtBooked: false,
    note: null,
    shareCode: 'abc',
    capacity: 2,
    freeSpots: 2 - participants.length,
    ...more,
    participants,
  };
}

const JOINED: Partial<GameDetails> = { participants: [HOST, player(ME)], status: 'FULL' };
const MINE: Partial<GameDetails> = { authorId: ME, participants: [player(ME)] };

beforeAll(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listClubs).mockResolvedValue([CLUB]);
  vi.mocked(getGameResult).mockResolvedValue({ matchId: null, canEnterResult: false });
});

function renderGame(shown: GameDetails | ApiError = game(), id = '5') {
  if (shown instanceof ApiError) vi.mocked(getGame).mockRejectedValue(shown);
  else vi.mocked(getGame).mockResolvedValue(shown);
  render(
    <PlayerProvider player={{ account: ACCOUNT, profile: PROFILE }}>
      <GameScreen id={id} />
    </PlayerProvider>,
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => userEvent.click(button(name));
const loaded = () => screen.findByRole('heading', { name: 'Players' });
const dialog = () => screen.getByRole('dialog');

describe('GameScreen', () => {
  it.each<[string, Partial<GameDetails>, string]>([
    ['the player can join', {}, 'Join this game'],
    ['the player is in', JOINED, 'Leave'],
    ['the player is the author', MINE, 'Cancel game'],
  ])('offers what fits when %s', async (_, more, name) => {
    renderGame(game(more));
    await loaded();

    expect(button(name)).toBeEnabled();
  });

  it('leads from the other players’ names to their pages, and not from one’s own', async () => {
    renderGame(game(JOINED));
    await loaded();

    expect(screen.getByRole('link', { name: 'Player 2' })).toHaveAttribute('href', '/players/2');
    expect(screen.queryByRole('link', { name: 'Ana' })).not.toBeInTheDocument();
  });

  it.each<[string, Partial<GameDetails>, string]>([
    ['full', { status: 'FULL' }, 'This game is full.'],
    ['cancelled', { status: 'CANCELLED' }, 'Nobody can join a cancelled game.'],
    ['started', { ...JOINED, startsAt: inHours(-1) }, 'This game has already started.'],
  ])('has no button when the game is %s', async (_, more, sentence) => {
    renderGame(game(more));
    await loaded();

    expect(screen.getByText(sentence)).toBeVisible();
    expect(screen.queryByRole('button', { name: /Join|Leave|Cancel/ })).not.toBeInTheDocument();
  });

  it('leaves once on a double press, then offers to join again', async () => {
    vi.mocked(leaveGame).mockResolvedValue(game());
    renderGame(game(JOINED));
    await loaded();
    await press('Leave');
    expect(leaveGame).not.toHaveBeenCalled();

    await userEvent.dblClick(within(dialog()).getByRole('button', { name: 'Leave game' }));

    expect(leaveGame).toHaveBeenCalledExactlyOnceWith(5);
    expect(button('Join this game')).toHaveFocus();
    expect(screen.getByText('You left the game.')).toBeInTheDocument();
  });

  it('cancels only once the author has confirmed', async () => {
    vi.mocked(cancelGame).mockResolvedValue(game({ ...MINE, status: 'CANCELLED' }));
    renderGame(game(MINE));
    await loaded();
    await press('Cancel game');
    expect(cancelGame).not.toHaveBeenCalled();

    await userEvent.click(within(dialog()).getByRole('button', { name: 'Cancel game' }));

    expect(cancelGame).toHaveBeenCalledExactlyOnceWith(5);
    expect(screen.getByText('The game was cancelled.')).toBeInTheDocument();
  });

  it('says why a cancel was refused and shows the game as it now is', async () => {
    const detail = 'This game has already started';
    vi.mocked(cancelGame).mockRejectedValue(new ApiError(409, { detail }));
    renderGame(game(MINE));
    await loaded();
    await press('Cancel game');
    vi.mocked(getGame).mockResolvedValue(game({ startsAt: inHours(-1) }));

    await userEvent.click(within(dialog()).getByRole('button', { name: 'Cancel game' }));

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(`${detail}.`);
    expect(within(dialog()).queryByRole('button', { name: 'Cancel game' })).not.toBeInTheDocument();
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Close' }));
    expect(screen.getByText(`${detail}.`, { selector: '[data-focus]' })).toBeVisible();
  });

  it('shows why a join was refused and reads the game again', async () => {
    const detail = 'This game is full';
    vi.mocked(joinGame).mockRejectedValue(new ApiError(409, { detail }));
    renderGame();
    await loaded();
    vi.mocked(getGame).mockResolvedValue(game({ status: 'FULL', freeSpots: 0 }));

    await press('Join this game');

    expect(screen.getByRole('alert')).toHaveTextContent(`${detail}.`);
    expect(getGame).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('1 spot open')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Join this game' })).not.toBeInTheDocument();
  });

  it('keeps the game and the reason when it cannot be read again', async () => {
    vi.mocked(joinGame).mockRejectedValue(new ApiError(0, {}));
    renderGame();
    await loaded();
    vi.mocked(getGame).mockRejectedValue(new ApiError(0, {}));

    await press('Join this game');

    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(screen.getByRole('heading', { name: 'Players' })).toBeVisible();
  });

  it.each([
    [3.5, 4, true],
    [4.5, 5, false],
  ])('says Fits you for levels %s to %s: %s', async (levelMin, levelMax, fits) => {
    renderGame(game({ levelMin, levelMax }));
    await loaded();

    expect(Boolean(screen.queryByText('Fits you'))).toBe(fits);
  });

  it('leaves out what is not known about a player', async () => {
    const unknown = player(2, { ntrp: null, rating: null, provisional: true });
    renderGame(game({ participants: [unknown] }));
    await loaded();

    expect(screen.getByText('Player 2').closest('li')).toHaveTextContent(/^P2Player 2host$/);
  });

  it('links a web booking address in a new tab', async () => {
    vi.mocked(listClubs).mockResolvedValue([{ ...CLUB, clickplayUrl: 'https://example.com/b' }]);
    renderGame();

    const link = await screen.findByRole('link', { name: 'Book on Click&Play' });

    expect(link).toHaveAttribute('href', 'https://example.com/b');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener');
  });

  it('does not link a booking address that is not a web address', async () => {
    vi.mocked(listClubs).mockResolvedValue([{ ...CLUB, clickplayUrl: 'javascript:alert(1)' }]);
    renderGame();

    expect(await screen.findByText('Borovo 1')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Book on Click&Play' })).not.toBeInTheDocument();
  });

  it('says that a missing game is not available', async () => {
    renderGame(new ApiError(404, {}));

    expect(await screen.findByRole('heading', { name: "This game isn't available" })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to games' })).toHaveAttribute('href', '/games');
  });

  it.each(['abc', '0', '-1', '1.5'])('does not ask the server about the id %s', (id) => {
    renderGame(game(), id);

    expect(screen.getByRole('heading', { name: "This game isn't available" })).toBeVisible();
    expect(getGame).not.toHaveBeenCalled();
  });
});

const comeBack = () =>
  act(async () => {
    fireEvent.focus(window);
    fireEvent(document, new Event('visibilitychange'));
  });

describe('coming back to the app', () => {
  it('reads the game again', async () => {
    renderGame(game(MINE));
    await loaded();
    vi.mocked(getGame).mockResolvedValue(game({ ...JOINED, authorId: ME }));

    await comeBack();

    expect(screen.getByRole('link', { name: 'Player 2' })).toBeInTheDocument();
    expect(getGame).toHaveBeenCalledTimes(2);
  });

  it('judges a start that has passed since by the time of the new answer', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.mocked(getGameResult).mockResolvedValue({ matchId: null, canEnterResult: true });
    renderGame(game(JOINED));
    await loaded();
    vi.setSystemTime(Date.now() + 96 * HOUR);

    await comeBack();

    expect(await screen.findByRole('link', { name: 'Enter score' })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('reads the score of a started game again', async () => {
    vi.mocked(getGameResult).mockResolvedValue({ matchId: null, canEnterResult: true });
    renderGame(game({ ...JOINED, startsAt: inHours(-2) }));
    await screen.findByRole('link', { name: 'Enter score' });
    vi.mocked(getGameResult).mockResolvedValue({ matchId: 9, canEnterResult: false });

    await comeBack();

    expect(screen.getByRole('link', { name: 'See the score' })).toHaveAttribute(
      'href',
      '/matches/9',
    );
  });
});

describe('the court booking', () => {
  const booking = () => screen.queryByRole('button', { name: /^(Mark as booked|Undo)/ });
  const court = () => screen.getByText(/^Court (booked|not booked yet)$/, { selector: 'div' });
  const answerAsAsked = () =>
    vi
      .mocked(setCourtBooked)
      .mockImplementation(async (_, courtBooked) => game({ ...MINE, courtBooked }));

  it('is marked and unmarked by the author, keeping the focus and saying so', async () => {
    answerAsAsked();
    renderGame(game(MINE));
    await loaded();

    await userEvent.click(booking()!);

    expect(setCourtBooked).toHaveBeenLastCalledWith(5, true);
    expect(court()).toHaveTextContent('Court booked');
    expect(booking()).toHaveAccessibleName('Undo: mark the court as not booked');
    expect(booking()).toHaveFocus();
    expect(screen.getByText('Court booked', { selector: '[role="status"]' })).toBeInTheDocument();

    await userEvent.click(booking()!);

    expect(setCourtBooked).toHaveBeenLastCalledWith(5, false);
    expect(booking()).toHaveAccessibleName('Mark as booked: the court');
    expect(booking()).toHaveFocus();
  });

  it('sends one request on a double press', async () => {
    vi.mocked(setCourtBooked).mockReturnValue(new Promise(() => {}));
    renderGame(game(MINE));
    await loaded();

    await userEvent.dblClick(booking()!);

    expect(setCourtBooked).toHaveBeenCalledOnce();
    expect(booking()).toHaveAttribute('aria-busy', 'true');
  });

  it.each<[string, Partial<GameDetails>]>([
    ['another player', {}],
    ['a player who is in', JOINED],
    ['the author of a cancelled game', { ...MINE, status: 'CANCELLED' }],
    ['the author of a started game', { ...MINE, startsAt: inHours(-1) }],
  ])('is only told to %s', async (_, more) => {
    renderGame(game({ ...more, courtBooked: true }));
    await loaded();

    expect(court()).toHaveTextContent('Court booked');
    expect(booking()).not.toBeInTheDocument();
  });

  it.each<[string, Partial<GameDetails>]>([
    ['This game was cancelled', { status: 'CANCELLED' }],
    ['This game has already started', { startsAt: inHours(-1) }],
  ])('keeps the reason "%s" once the game is read again', async (detail, now) => {
    vi.mocked(setCourtBooked).mockRejectedValue(new ApiError(409, { detail }));
    renderGame(game(MINE));
    await loaded();
    vi.mocked(getGame).mockResolvedValue(game({ ...MINE, ...now }));

    await userEvent.click(booking()!);

    expect(getGame).toHaveBeenCalledTimes(2);
    expect(booking()).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(`${detail}.`);
    expect(screen.getByRole('alert').parentElement).toHaveFocus();
  });

  it('keeps the button when the server cannot be reached', async () => {
    vi.mocked(setCourtBooked).mockRejectedValue(new ApiError(0, {}));
    renderGame(game(MINE));
    await loaded();

    await userEvent.click(booking()!);

    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(court()).toHaveTextContent('Court not booked yet');
    expect(booking()).toHaveFocus();
  });
});

describe("the score of a started game, in its player's bar", () => {
  const PLAYED: Partial<GameDetails> = { ...JOINED, startsAt: inHours(-2) };
  const link = (name: string) => screen.findByRole('link', { name });
  const sentence = () => screen.getByText('This game has already started.');

  it('offers to enter it', async () => {
    vi.mocked(getGameResult).mockResolvedValue({ matchId: null, canEnterResult: true });
    renderGame(game(PLAYED));

    expect(await link('Enter score')).toHaveAttribute('href', '/games/5/score');
    expect(screen.queryByText('This game has already started.')).not.toBeInTheDocument();
    expect(getGameResult).toHaveBeenCalledWith(5);
  });

  it('leads to the one that was entered', async () => {
    vi.mocked(getGameResult).mockResolvedValue({ matchId: 9, canEnterResult: false });
    renderGame(game(PLAYED));

    expect(await link('See the score')).toHaveAttribute('href', '/matches/9');
  });

  it('says only that it has started when neither is possible, or while asking', async () => {
    vi.mocked(getGameResult).mockReturnValue(new Promise(() => {}));
    renderGame(game(PLAYED));
    await loaded();

    expect(sentence()).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /score/i })).not.toBeInTheDocument();
  });

  it('can ask again after a failure', async () => {
    vi.mocked(getGameResult)
      .mockRejectedValueOnce(new ApiError(0, {}))
      .mockResolvedValueOnce({ matchId: null, canEnterResult: true });
    renderGame(game(PLAYED));
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(sentence()).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await link('Enter score')).toBeInTheDocument();
  });

  it.each<[string, Partial<GameDetails>]>([
    ['one who did not play', { startsAt: inHours(-2) }],
    ['a cancelled game', { ...PLAYED, status: 'CANCELLED' }],
    ['a game still to come', JOINED],
  ])('is not asked for %s', async (_, more) => {
    renderGame(game(more));
    await loaded();

    expect(getGameResult).not.toHaveBeenCalled();
  });
});

describe('the link to the club', () => {
  const show = async (club: object) => {
    vi.mocked(listClubs).mockResolvedValue([{ ...CLUB, ...club }]);
    vi.mocked(getGame).mockResolvedValue(game());
    vi.mocked(getGameResult).mockResolvedValue({ matchId: null, canEnterResult: false });
    render(
      <PlayerProvider player={{ account: ACCOUNT, profile: PROFILE }}>
        <GameScreen id="5" />
      </PlayerProvider>,
    );
    await screen.findByText(CLUB.address);
  };
  const booking = 'https://clickplay.example/borovo';
  const own = 'https://borovo.example';

  it('books on Click&Play where the club is there', async () => {
    await show({ clickplayUrl: booking, websiteUrl: own });

    expect(screen.getByRole('link', { name: 'Book on Click&Play' })).toHaveAttribute(
      'href',
      booking,
    );
    expect(screen.queryByRole('link', { name: 'Club website' })).not.toBeInTheDocument();
  });

  it('leads to the club site otherwise', async () => {
    await show({ clickplayUrl: null, websiteUrl: own });

    expect(screen.getByRole('link', { name: 'Club website' })).toHaveAttribute('href', own);
  });

  it('has no link with neither', async () => {
    await show({ clickplayUrl: null });

    expect(screen.queryByRole('link', { name: /Click&Play|Club website/ })).not.toBeInTheDocument();
  });
});
