import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  enterGameResult,
  getGame,
  getGameResult,
  type GameDetails,
  type MatchDetails,
} from '@/lib/api';
import { ScoreScreen } from './ScoreScreen';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  enterGameResult: vi.fn(),
  getGame: vi.fn(),
  getGameResult: vi.fn(),
}));

const ACCOUNT = { id: 1, email: 'ana@example.com', displayName: 'Ana' };
const player = (userId: number, displayName: string) => ({ userId, displayName });
const SINGLES = [player(1, 'Ana'), player(2, 'Stefan')];
const DOUBLES = [...SINGLES, player(3, 'Vera'), player(4, 'Gosho')];

const game = (more: Partial<GameDetails> = {}) =>
  ({
    id: 5,
    clubName: 'Borovo',
    format: 'SINGLES',
    startsAt: '2026-11-17T16:00:00Z',
    participants: SINGLES as GameDetails['participants'],
    ...more,
  }) as GameDetails;

const OPEN = { matchId: null, canEnterResult: true };
const sent = () => vi.mocked(enterGameResult).mock.calls[0]![1];
const games = () => sent().sets.map((set) => [set.games1, set.games2]);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getGame).mockResolvedValue(game());
  vi.mocked(getGameResult).mockResolvedValue(OPEN);
  vi.mocked(enterGameResult).mockResolvedValue({ id: 9 } as MatchDetails);
});

async function open(id = '5') {
  render(
    <PlayerProvider player={{ account: ACCOUNT, profile: null }}>
      <ScoreScreen id={id} />
    </PlayerProvider>,
  );
  await screen.findByRole('table');
}

const keys = () => screen.getByRole('group', { name: /· Set \d$/ });
const tap = async (...digits: number[]) => {
  for (const digit of digits) {
    await userEvent.click(within(keys()).getByRole('button', { name: String(digit) }));
  }
};
const cell = (name: string) => screen.getByRole('button', { name });
const send = () => userEvent.click(screen.getByRole('button', { name: /^Send to/ }));
const alert = () => screen.getByRole('alert');

describe('entering a score', () => {
  it('fills the cells from the keypad and sends them once', async () => {
    vi.mocked(enterGameResult).mockReturnValue(new Promise(() => {}));
    await open();
    expect(screen.getByText('Tue 17 Nov · Borovo')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'You · Set 1' })).toBeInTheDocument();

    await tap(6, 4, 6, 3);
    expect(cell('Stefan, set 2, 3 games')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('You win', { exact: false })).toHaveTextContent('You win 2–0');
    await userEvent.dblClick(screen.getByRole('button', { name: 'Send to Stefan' }));

    expect(enterGameResult).toHaveBeenCalledTimes(1);
    expect(games()).toEqual([
      [6, 4],
      [6, 3],
    ]);
    expect(sent().partnerId).toBeUndefined();
  });

  it('moves to the match once sent', async () => {
    await open();
    await tap(6, 4);
    expect(screen.getByText('Only one set? Leave set 2 empty.')).toBeInTheDocument();

    await send();

    expect(replace).toHaveBeenCalledWith('/matches/9');
  });

  it('takes the digits of the keyboard, and Tab to choose a cell', async () => {
    await open();

    await userEvent.keyboard('64');
    expect(cell('You, set 1, 6 games')).toBeInTheDocument();
    cell('You, set 1, 6 games').focus();
    await userEvent.keyboard('{Enter}7');

    expect(cell('You, set 1, 7 games')).toBeInTheDocument();
    expect(cell('You, set 2, empty')).toHaveFocus();
  });

  it('asks for the tiebreak at 7-6 and derives the winner', async () => {
    await open();
    await tap(6, 7);
    await send();
    expect(alert()).toHaveTextContent('Add the tiebreak points of set 1.');
    const points = screen.getByLabelText('Your tiebreak points, set 1');
    expect(points).toHaveFocus();

    await userEvent.type(points, '5');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Stefan 7–5')).toBeInTheDocument();
    expect(cell('You, set 1, 6 games, 5 tiebreak points')).toBeInTheDocument();
    await send();
    expect(sent().sets[0]).toMatchObject({ tiebreak1: 5, tiebreak2: 7 });
  });

  it('replaces the keypad by who won, for a match tiebreak', async () => {
    await open();
    await tap(6, 4, 3, 6);
    await userEvent.click(screen.getByRole('button', { name: /match tiebreak \(to 10\)/ }));
    expect(screen.queryByRole('group', { name: /· Set/ })).not.toBeInTheDocument();
    const winner = screen.getByRole('group', { name: 'Who won the match tiebreak?' });

    await userEvent.click(within(winner).getByRole('button', { name: 'You' }));
    await userEvent.type(screen.getByLabelText('Points of Stefan in the match tiebreak'), '8');

    expect(screen.getByText('You 10–8')).toBeInTheDocument();
    expect(cell('Stefan, match tiebreak, 8 points')).toBeInTheDocument();
    await send();
    expect(sent().sets[2]).toMatchObject({ games1: null, tiebreak1: 10, matchTiebreak: true });
  });

  it('says what is half filled, and chooses the empty cell', async () => {
    await open();
    await tap(6);
    await userEvent.click(cell('You, set 2, empty'));

    await send();

    expect(enterGameResult).not.toHaveBeenCalled();
    expect(alert()).toHaveTextContent('Set 1 needs both numbers.');
    expect(cell('Stefan, set 1, empty')).toHaveFocus();
  });

  it("shows the server's sentence, marks its set and keeps the numbers", async () => {
    const detail = '6-5 is not a possible set score';
    vi.mocked(enterGameResult).mockRejectedValue(new ApiError(400, { detail }));
    await open();
    await tap(6, 5);

    await send();

    expect(alert()).toHaveTextContent(`${detail}.`);
    expect(cell('You, set 1, 6 games')).toHaveAttribute('data-refused', 'true');
    expect(cell('Stefan, set 1, 5 games')).toHaveAttribute('data-refused', 'true');
    await userEvent.click(cell('Stefan, set 1, 5 games'));
    await tap(4);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(cell('You, set 1, 6 games')).not.toHaveAttribute('data-refused');
  });

  it('leads to the score another player sent first', async () => {
    vi.mocked(enterGameResult).mockRejectedValue(new ApiError(409, { detail: 'Already' }));
    vi.mocked(getGameResult)
      .mockResolvedValueOnce(OPEN)
      .mockResolvedValue({ matchId: 12, canEnterResult: false });
    await open();
    await tap(6, 4);

    await send();

    expect(alert()).toHaveTextContent('Another player already sent a score for this game.');
    expect(screen.getByRole('link', { name: 'See their score' })).toHaveAttribute(
      'href',
      '/matches/12',
    );
    expect(cell('You, set 1, 6 games')).toBeInTheDocument();
  });

  it('shows the sentence of another conflict', async () => {
    const detail = 'The game does not have enough players';
    vi.mocked(enterGameResult).mockRejectedValue(new ApiError(409, { detail }));
    await open();
    await tap(6, 4);

    await send();

    expect(alert()).toHaveTextContent(`${detail}.`);
  });
});

describe('a doubles score', () => {
  beforeEach(() => {
    vi.mocked(getGame).mockResolvedValue(
      game({ format: 'DOUBLES', participants: DOUBLES as GameDetails['participants'] }),
    );
  });

  it('needs a partner, who then stands beside the player', async () => {
    await open();
    await tap(6, 4);
    await send();
    expect(alert()).toHaveTextContent('Choose who your partner was.');
    expect(screen.getByRole('radio', { name: 'Stefan' })).toHaveFocus();

    // With the first of the others as partner, the lower row must not carry their initials.
    await userEvent.click(screen.getByRole('radio', { name: 'Stefan' }));
    expect(screen.getByRole('rowheader', { name: 'Vera & Gosho' }).textContent).toBe(
      'VVera & Gosho',
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Vera' }));

    expect(screen.getByRole('rowheader', { name: 'You & Vera' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Stefan & Gosho' })).toBeInTheDocument();
    const avatars = screen.getAllByRole('rowheader').map((row) => row.textContent);
    expect(avatars).toEqual(['AYou & Vera', 'SStefan & Gosho']);
    await userEvent.click(screen.getByRole('button', { name: 'Send to the other pair' }));
    expect(sent().partnerId).toBe(3);
  });
});

describe('where a score cannot be entered', () => {
  const show = (id = '5') =>
    render(
      <PlayerProvider player={{ account: ACCOUNT, profile: null }}>
        <ScoreScreen id={id} />
      </PlayerProvider>,
    );

  it('goes to the match that is there, in place of this screen', async () => {
    vi.mocked(getGameResult).mockResolvedValue({ matchId: 9, canEnterResult: false });

    show();

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/matches/9'));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('says so, with the way back to the game', async () => {
    vi.mocked(getGameResult).mockResolvedValue({ matchId: null, canEnterResult: false });

    show();

    const back = await screen.findByRole('link', { name: 'Back to the game' });
    expect(back).toHaveAttribute('href', '/games/5');
  });

  it.each(['5', 'abc'])('knows no game "%s" of another player', async (id) => {
    vi.mocked(getGameResult).mockRejectedValue(new ApiError(404, {}));

    show(id);

    expect(await screen.findByText("This game isn't available")).toBeInTheDocument();
  });
});
