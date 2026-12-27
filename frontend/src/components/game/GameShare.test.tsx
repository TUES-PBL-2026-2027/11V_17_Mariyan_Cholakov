import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { joinGame, leaveGame, type GameDetails, type Player } from '@/lib/api';
import { barState, type BarState } from './bar-state';
import { GameBar } from './GameBar';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  joinGame: vi.fn(),
  leaveGame: vi.fn(),
}));

const ME = 1;
// The clock of the tests; the game is on Tuesday at 18:00 in Sofia.
const NOW = new Date('2026-11-22T10:00:00Z');
const URL_OF_GAME = `${window.location.origin}/g/x7Kp`;
const TEXT = 'Singles on Tue 24 Nov at 18:00, anyone 3.5–4.0?';

const player = (userId: number): Player => ({
  userId,
  displayName: `Player ${userId}`,
  ntrp: 4,
  rating: null,
  provisional: false,
  reliability: null,
});

function game(more: Partial<GameDetails> = {}): GameDetails {
  return {
    id: 5,
    authorId: 2,
    groupId: null,
    clubId: 7,
    clubName: 'Borovo',
    format: 'SINGLES',
    startsAt: '2026-11-24T16:00:00Z',
    endsAt: '2026-11-24T17:00:00Z',
    levelMin: 3.5,
    levelMax: 4,
    status: 'OPEN',
    courtBooked: false,
    note: null,
    shareCode: 'x7Kp',
    capacity: 2,
    freeSpots: 1,
    participants: [player(2)],
    ...more,
  };
}

const JOINED = game({ participants: [player(2), player(ME)], status: 'FULL', freeSpots: 0 });
const MINE = game({ authorId: ME, participants: [player(ME)] });

function Bar({ first, state }: { first: GameDetails; state?: BarState }) {
  const [shown, show] = useState(first);
  const now = state ?? barState(shown, ME, NOW);
  return <GameBar game={shown} state={now} show={show} reload={() => {}} />;
}

const share = vi.fn<(data: ShareData) => Promise<void>>();
const writeText = vi.fn<(text: string) => Promise<void>>();

/** Both are set in every test, so that none passes by way of the other. */
function device({ canShare = true, canCopy = true } = {}) {
  vi.stubGlobal('navigator', {
    share: canShare ? share : undefined,
    clipboard: canCopy ? { writeText } : undefined,
  });
}

const button = (name: string) => screen.getByRole('button', { name });
// Not userEvent, which puts a clipboard of its own in the navigator.
const press = (name: string) => fireEvent.click(button(name));
const names = () => screen.getAllByRole('button').map((one) => one.getAttribute('aria-label'));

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
  share.mockResolvedValue();
  writeText.mockResolvedValue();
  device();
});

afterEach(() => vi.unstubAllGlobals());

describe('sharing a game', () => {
  it('hands the words and the link to the share sheet', async () => {
    render(<Bar first={game()} />);

    press('Share link');

    expect(share).toHaveBeenCalledExactlyOnceWith({ text: TEXT, url: URL_OF_GAME });
    await Promise.resolve();
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByText('Link copied')).not.toBeInTheDocument();
  });

  it('names one level once', () => {
    render(<Bar first={game({ levelMin: 4, levelMax: 4, format: 'DOUBLES' })} />);

    press('Share link');

    expect(share.mock.calls[0]?.[0].text).toBe('Doubles on Tue 24 Nov at 18:00, anyone 4.0?');
  });

  it('shows nothing when the player closes the sheet', async () => {
    share.mockRejectedValue(new DOMException('', 'AbortError'));
    render(<Bar first={game()} />);

    press('Share link');
    await Promise.resolve();

    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByText(/copied|Copy this link/)).not.toBeInTheDocument();
  });

  it.each([
    ['sharing fails', true],
    ['there is no share sheet', false],
  ])('copies the link and says so when %s', async (_, canShare) => {
    share.mockRejectedValue(new DOMException('', 'NotAllowedError'));
    device({ canShare });
    render(<Bar first={game()} />);

    press('Share link');

    const said = await screen.findByText('Link copied');
    expect(said.closest('[role="status"]')).not.toHaveClass('sr-only');
    expect(writeText).toHaveBeenCalledExactlyOnceWith(URL_OF_GAME);
    expect(share).toHaveBeenCalledTimes(canShare ? 1 : 0);
  });

  it.each([
    ['there is no clipboard', false],
    ['the clipboard refuses', true],
  ])('shows the link to copy by hand when %s', async (_, canCopy) => {
    writeText.mockRejectedValue(new DOMException('', 'NotAllowedError'));
    device({ canShare: false, canCopy });
    render(<Bar first={game()} />);

    press('Share link');

    expect(await screen.findByText(URL_OF_GAME)).toHaveClass('select-all', 'wrap-anywhere');
    expect(screen.getByText('Copy this link to share it:')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledTimes(canCopy ? 1 : 0);
  });

  it('opens one sheet for a double tap', () => {
    share.mockReturnValue(new Promise(() => {}));
    render(<Bar first={game()} />);

    press('Share link');
    press('Share link');

    expect(share).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
  });
});

describe('where sharing is offered', () => {
  it('is the main action of the author, above cancelling', () => {
    render(<Bar first={MINE} />);

    const [first, second] = screen.getAllByRole('button');
    expect(first).toHaveTextContent('Share this game');
    expect(second).toHaveTextContent('Cancel game');
  });

  it('stands beside joining and leaving', () => {
    const { unmount } = render(<Bar first={game()} />);
    expect(names()).toEqual([null, 'Share link']);
    unmount();

    render(<Bar first={{ ...JOINED, format: 'DOUBLES', status: 'OPEN', freeSpots: 2 }} />);
    expect(names()).toEqual([null, 'Share link']);
  });

  it.each<[string, GameDetails, BarState]>([
    ['the game is full', game({ status: 'FULL', freeSpots: 0 }), 'full'],
    ['it has started', game(), 'started'],
    ['it is cancelled', game({ status: 'CANCELLED' }), 'cancelled'],
    ['a player is in a full game', JOINED, 'joined'],
    ["the author's game is full", { ...MINE, status: 'FULL', freeSpots: 0 }, 'author'],
  ])('is not offered when %s', (_, shown, state) => {
    render(<Bar first={shown} state={state} />);

    expect(screen.queryByRole('button', { name: /Share/ })).not.toBeInTheDocument();
  });
});

describe('focus', () => {
  it('moves from Join to where the player now stands', async () => {
    vi.mocked(joinGame).mockResolvedValue(JOINED);
    render(<Bar first={game()} />);
    button('Join this game').focus();

    press('Join this game');

    // Also read out from a region, so the one in the bar is asked for.
    const standing = () => screen.getByText("You're in", { selector: '[data-focus]' });
    await waitFor(() => expect(standing()).toHaveFocus());
  });

  it('moves to Join after leaving, not to sharing', async () => {
    vi.mocked(leaveGame).mockResolvedValue(game());
    render(<Bar first={JOINED} />);
    press('Leave');

    press('Leave game');

    await waitFor(() => expect(button('Join this game')).toHaveFocus());
  });

  it('moves to cancelling when the question about it is closed', async () => {
    render(<Bar first={MINE} />);
    press('Cancel game');

    press('Keep the game');

    const cancel = screen.getAllByRole('button', { name: 'Cancel game' })[0];
    await waitFor(() => expect(cancel).toHaveFocus());
  });
});
