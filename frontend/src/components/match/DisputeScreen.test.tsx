import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  disputeMatch,
  getGroup,
  getMatch,
  type GroupDetails,
  type MatchDetails,
} from '@/lib/api';
import { DisputeScreen } from './DisputeScreen';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  disputeMatch: vi.fn(),
  getGroup: vi.fn(),
  getMatch: vi.fn(),
}));

const player = (userId: number, displayName: string) => ({ userId, displayName });
const IVAN = 1;
const STEFAN = 2;

const set = (games1: number, games2: number) => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
});

const match = (more: Partial<MatchDetails> = {}): MatchDetails => ({
  id: 9,
  source: 'PAST_RESULT',
  format: 'SINGLES',
  status: 'AWAITING_CONFIRMATION',
  playedAt: '2026-11-17T16:00:00Z',
  groupId: 3,
  gamePostId: null,
  enteredBy: 7,
  side1: [player(IVAN, 'Ivan')],
  side2: [player(STEFAN, 'Stefan')],
  sets: [set(6, 4), set(6, 3)],
  winnerSide: 1,
  confirmDeadline: '2026-12-24T16:00:00Z',
  confirmedAt: null,
  canAnswer: true,
  dispute: null,
  ...more,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getGroup).mockResolvedValue({ name: 'Tuesday Tennis' } as GroupDetails);
  vi.mocked(disputeMatch).mockResolvedValue(match());
});

async function show(shown = match(), viewer = STEFAN) {
  vi.mocked(getMatch).mockResolvedValue(shown);
  const account = { id: viewer, email: 'x@example.com', displayName: 'X' };
  render(
    <PlayerProvider player={{ account, profile: null }}>
      <DisputeScreen id="9" />
    </PlayerProvider>,
  );
  await screen.findByRole('radio', { name: 'The score is wrong' });
}

const click = (name: string | RegExp) =>
  act(async () => fireEvent.click(screen.getByRole('button', { name })));
const send = () => click('Send dispute');
const choose = (name: string) =>
  act(async () => fireEvent.click(screen.getByRole('radio', { name })));
const note = () => screen.getByLabelText('Anything to add? (optional)');
const sentBody = () => vi.mocked(disputeMatch).mock.calls[0]![1];

/** Sets the upper row's and then the lower row's games of one set. */
async function type(cell: string, digit: number) {
  await click(cell);
  await click(String(digit));
}

describe('disputing a score', () => {
  it('starts from the score that was sent, seen from the viewer side', async () => {
    await show();

    expect(screen.getByRole('radio', { name: 'The score is wrong' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'You, set 1, 4 games' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ivan, set 1, 6 games' })).toBeInTheDocument();
    expect(note()).toHaveAttribute('maxlength', '300');
  });

  // The server keeps side 1 first; the screen shows the viewer first.
  it('turns the proposal back for a player of the second side', async () => {
    await show();
    await type('You, set 1, 4 games', 7);
    await type('Ivan, set 1, 6 games', 5);

    await send();

    expect(disputeMatch).toHaveBeenCalledWith(9, expect.anything());
    expect(sentBody()).toEqual({
      reason: 'WRONG_SCORE',
      proposedSets: [set(5, 7), set(6, 3)],
    });
    expect(router.replace).toHaveBeenCalledWith('/matches/9');
  });

  it('leaves it as it is for a player of the first side', async () => {
    await show(match(), IVAN);
    await type('You, set 1, 6 games', 7);
    await type('Stefan, set 1, 4 games', 5);

    await send();

    expect(sentBody().proposedSets).toEqual([set(7, 5), set(6, 3)]);
  });

  it('does not send the score that was sent', async () => {
    await show();

    await send();

    expect(screen.getByRole('alert')).toHaveTextContent(
      "That's the score that was sent. Change what's wrong.",
    );
    expect(disputeMatch).not.toHaveBeenCalled();
  });

  it('sends the reason and the note, without a score, for a match not played', async () => {
    await show();
    await choose("We didn't play");
    fireEvent.change(note(), { target: { value: '  I was away.  ' } });

    await send();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(sentBody()).toEqual({ reason: 'DIDNT_PLAY', comment: 'I was away.' });
  });

  it('keeps what was typed while another reason is looked at', async () => {
    await show();
    await type('You, set 1, 4 games', 7);
    await choose('Something else');
    await act(async () => fireEvent.keyDown(window, { key: '1' }));
    await choose('The score is wrong');

    expect(screen.getByRole('button', { name: /^You, set 1, 7/ })).toBeInTheDocument();
  });

  it.each<[string, () => void, string]>([
    [
      'a live group',
      () => {},
      "An admin of Tuesday Tennis settles it. Ratings don't change until then.",
    ],
    [
      'a group that answers 404',
      () => vi.mocked(getGroup).mockRejectedValue(new ApiError(404, {})),
      "If this match's group was deleted, disputing voids the match. Otherwise a group admin settles it.",
    ],
    [
      'a group that cannot be asked about',
      () => vi.mocked(getGroup).mockRejectedValue(new ApiError(0, {})),
      "Disputing doesn't change anyone's rating.",
    ],
  ])('says what follows for %s', async (_, arrange, text) => {
    arrange();

    await show();

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send dispute' })).toBeInTheDocument();
  });

  it('speaks of no rating to wait for in doubles', async () => {
    await show(match({ format: 'DOUBLES' }));

    expect(screen.getByText('An admin of Tuesday Tennis settles it.')).toBeInTheDocument();
  });

  it('says plainly that a match without a group is voided', async () => {
    await show(match({ groupId: null }));

    expect(screen.getByText(/nobody can settle it/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dispute and void the match' })).toBeInTheDocument();
    expect(getGroup).not.toHaveBeenCalled();
  });

  it('leads to the match when it changed while the player was writing', async () => {
    vi.mocked(disputeMatch).mockRejectedValue(new ApiError(409, {}));
    await show();
    await choose('Something else');

    await send();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'This score changed while you were writing.',
    );
    expect(screen.getByRole('link', { name: 'See the match' })).toHaveAttribute(
      'href',
      '/matches/9',
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('marks the set the server refused and keeps the numbers', async () => {
    const detail = '5-6 is not a possible set score';
    vi.mocked(disputeMatch).mockRejectedValue(new ApiError(400, { detail }));
    await show();
    await type('You, set 1, 4 games', 6);
    await type('Ivan, set 1, 6 games', 5);

    await send();

    expect(screen.getByRole('alert')).toHaveTextContent("Set 1 isn't a possible score.");
    expect(screen.getByRole('button', { name: 'You, set 1, 6 games' })).toHaveAttribute(
      'data-refused',
      'true',
    );
  });

  it('is left for the match by who cannot answer', async () => {
    vi.mocked(getMatch).mockResolvedValue(match({ canAnswer: false }));
    const account = { id: 1, email: 'x@example.com', displayName: 'X' };

    render(
      <PlayerProvider player={{ account, profile: null }}>
        <DisputeScreen id="9" />
      </PlayerProvider>,
    );

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/matches/9'));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('knows no match of other players', async () => {
    vi.mocked(getMatch).mockRejectedValue(new ApiError(404, {}));
    const account = { id: 1, email: 'x@example.com', displayName: 'X' };

    render(
      <PlayerProvider player={{ account, profile: null }}>
        <DisputeScreen id="9" />
      </PlayerProvider>,
    );

    expect(await screen.findByText("This match isn't available")).toBeInTheDocument();
  });
});
