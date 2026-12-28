import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  acceptDispute,
  ApiError,
  confirmMatch,
  getMatch,
  getRankings,
  getRatingHistory,
  type MatchDetails,
  type RatingHistory,
} from '@/lib/api';
import { MatchScreen } from './MatchScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  acceptDispute: vi.fn(),
  confirmMatch: vi.fn(),
  getMatch: vi.fn(),
  getRankings: vi.fn(),
  getRatingHistory: vi.fn(),
}));

const player = (userId: number, displayName: string) => ({ userId, displayName });
const SENDER = 1;
const OPPONENT = 2;
const WHEN = 'Thu 24 Dec at 18:00';
const TERMS = `Nothing changes to your rating until you confirm. If you do nothing, this score counts on ${WHEN}.`;

const match = (more: Partial<MatchDetails> = {}): MatchDetails => ({
  id: 9,
  source: 'PAST_RESULT',
  format: 'SINGLES',
  status: 'AWAITING_CONFIRMATION',
  playedAt: '2026-11-17T16:00:00Z',
  groupId: 3,
  gamePostId: null,
  enteredBy: SENDER,
  side1: [player(SENDER, 'Ana')],
  side2: [player(OPPONENT, 'Stefan')],
  sets: [{ games1: 6, games2: 4, tiebreak1: null, tiebreak2: null, matchTiebreak: false }],
  winnerSide: 1,
  confirmDeadline: '2026-12-24T16:00:00Z',
  confirmedAt: null,
  canAnswer: true,
  canAnswerDispute: false,
  dispute: null,
  ...more,
});
const confirmed = (more: Partial<MatchDetails> = {}) =>
  match({ status: 'CONFIRMED', canAnswer: false, ...more });

const entry = (matchId: number, ratingBefore: number, ratingAfter: number) => ({
  matchId,
  ratingBefore,
  ratingAfter,
  change: ratingAfter - ratingBefore,
  ratedAt: '2026-11-18T10:00:00Z',
});
const history = (more: Partial<RatingHistory> = {}): RatingHistory => ({
  rating: 1641.4,
  deviation: 90,
  ratedMatches: 5,
  provisional: false,
  entries: [entry(9, 1629.6, 1641.4)],
  ...more,
});
const ranked = {
  entries: [],
  me: { position: 37, userId: OPPONENT, displayName: 'Stefan', rating: 1641.4 },
  page: 0,
  size: 1,
};

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getRatingHistory).mockResolvedValue(history());
  vi.mocked(getRankings).mockResolvedValue(ranked);
});

function show(shown: MatchDetails, viewer = OPPONENT) {
  vi.mocked(getMatch).mockResolvedValueOnce(shown);
  const account = { id: viewer, email: 'x@example.com', displayName: 'X' };
  render(
    <PlayerProvider player={{ account, profile: null }}>
      <MatchScreen id="9" />
    </PlayerProvider>,
  );
  return screen.findByRole('table');
}

const title = () => screen.getByRole('heading', { level: 1 });
const button = () => screen.getByRole('button', { name: 'Confirm score' });
const press = () => act(async () => fireEvent.click(button()));
// The back button is a link with an icon, so it has no text.
const links = () => screen.queryAllByRole('link').flatMap((one) => one.textContent || []);

describe('a score to confirm', () => {
  it('says who sent it and what happens without an answer, and offers to dispute it', async () => {
    await show(match());

    expect(title()).toHaveTextContent('Confirm score');
    expect(screen.getByText('Ana sent this score.')).toBeInTheDocument();
    expect(screen.getByText(TERMS)).toBeInTheDocument();
    expect(button()).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dispute score' })).toHaveAttribute(
      'href',
      '/matches/9/dispute',
    );
    expect(getRatingHistory).not.toHaveBeenCalled();
  });

  it('names no admin who added it', async () => {
    await show(match({ enteredBy: 7 }));

    expect(screen.getByText('A group admin added this score.')).toBeInTheDocument();
  });

  it('does not speak of ratings in doubles', async () => {
    await show(match({ format: 'DOUBLES' }));

    expect(screen.queryByText(/rating/)).not.toBeInTheDocument();
    expect(screen.getByText(/^If you do nothing, this score counts on/)).toBeInTheDocument();
  });

  it('has no button for who cannot answer', async () => {
    await show(match({ canAnswer: false }), SENDER);

    expect(screen.queryByRole('button', { name: 'Confirm score' })).not.toBeInTheDocument();
    expect(links()).toEqual([]);
  });

  it('is confirmed once, then shows the change and the rank', async () => {
    let answer: (match: MatchDetails) => void = () => {};
    vi.mocked(confirmMatch).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await show(match());

    fireEvent.click(button());
    fireEvent.click(button());
    await act(async () => answer(confirmed()));

    expect(confirmMatch).toHaveBeenCalledTimes(1);
    expect(confirmMatch).toHaveBeenCalledWith(9);
    expect(title()).toHaveTextContent('Score confirmed');
    expect(title()).toHaveFocus();
    expect(screen.getByText('Counts toward your rating')).toBeInTheDocument();
    expect(screen.getByText('Tue 17 Nov')).toBeInTheDocument();
    expect(await screen.findByText('From 1630 to 1641, +11')).toBeInTheDocument();
    expect(await screen.findByText('Rank #37 in Sofia')).toBeInTheDocument();
    expect(links()).toEqual(['Post a rematch', 'Find a game']);
    expect(screen.queryByText(/already confirmed/)).not.toBeInTheDocument();
  });

  it('keeps the links deaf for a moment after the press', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(confirmMatch).mockResolvedValue(confirmed());
    await show(match());

    await press();
    const bar = screen.getByRole('link', { name: 'Find a game', hidden: true }).parentElement;
    expect(bar).toHaveAttribute('inert');

    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(bar).not.toHaveAttribute('inert');
    vi.useRealTimers();
  });

  it('can be tried again after the network failed', async () => {
    vi.mocked(confirmMatch).mockRejectedValueOnce(new ApiError(0, {}));
    vi.mocked(confirmMatch).mockResolvedValue(confirmed());
    await show(match());

    await press();
    expect(screen.getByRole('alert')).toHaveTextContent(/./);
    expect(title()).toHaveTextContent('Confirm score');

    await press();
    expect(title()).toHaveTextContent('Score confirmed');
  });

  it.each<[MatchDetails['status'], string]>([
    ['CONFIRMED', 'This score was already confirmed.'],
    ['DISPUTED', 'This score changed before your answer arrived.'],
    ['VOIDED', 'This score changed before your answer arrived.'],
  ])('reads it again when it is already %s', async (status, notice) => {
    vi.mocked(confirmMatch).mockRejectedValue(new ApiError(409, {}));
    await show(match());
    vi.mocked(getMatch).mockResolvedValue(match({ status, canAnswer: false }));

    await press();

    expect(screen.getByText(notice)).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Confirm score' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says who is waited for when the score turns out to be disputed', async () => {
    const dispute = {
      reason: 'WRONG_SCORE' as const,
      comment: null,
      proposedSets: match().sets,
      raisedBy: OPPONENT,
      resolution: null,
      resolvedAt: null,
    };
    vi.mocked(confirmMatch).mockRejectedValue(new ApiError(409, {}));
    await show(match());
    vi.mocked(getMatch).mockResolvedValue(match({ status: 'DISPUTED', canAnswer: false, dispute }));

    await press();

    expect(screen.getByText('Waiting for Ana')).toBeInTheDocument();
  });

  it('says so on the dispute to answer it turned into, and not after the answer', async () => {
    const dispute = {
      reason: 'WRONG_SCORE' as const,
      comment: null,
      proposedSets: match().sets,
      raisedBy: SENDER,
      resolution: null,
      resolvedAt: null,
    };
    const added = { enteredBy: 7, canAnswer: false, dispute };
    const notice = 'This score changed before your answer arrived.';
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(confirmMatch).mockRejectedValue(new ApiError(409, {}));
    vi.mocked(acceptDispute).mockResolvedValue(match({ ...added, status: 'RESOLVED' }));
    await show(match({ enteredBy: 7 }));
    const disputed = match({ ...added, status: 'DISPUTED', canAnswerDispute: true });
    vi.mocked(getMatch).mockResolvedValue(disputed);

    await press();
    expect(screen.getByText(notice)).toHaveFocus();
    await act(async () => fireEvent.click(screen.getByText("Accept Ana's score")));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    await act(async () => fireEvent.click(screen.getByText('Accept this score')));
    vi.useRealTimers();

    expect(title()).toHaveTextContent('Score confirmed');
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('is read again, quietly, when the player comes back', async () => {
    await show(match());
    vi.mocked(getMatch).mockResolvedValue(confirmed());
    screen.getByRole('link', { name: 'Back' }).focus();

    await act(async () => {
      fireEvent.focus(window);
      fireEvent(document, new Event('visibilitychange'));
    });

    expect(getMatch).toHaveBeenCalledTimes(2);
    expect(title()).toHaveTextContent('Score confirmed');
    expect(screen.getByRole('link', { name: 'Back' })).toHaveFocus();
  });

  it('stays as it is when that read fails', async () => {
    await show(match());
    vi.mocked(getMatch).mockRejectedValue(new ApiError(0, {}));

    await act(async () => fireEvent.focus(window));

    expect(title()).toHaveTextContent('Confirm score');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('a score that counts', () => {
  it('is the same for who sent it, later', async () => {
    await show(confirmed(), SENDER);

    expect(title()).toHaveTextContent('Score confirmed');
    expect(await screen.findByText('From 1630 to 1641, +11')).toBeInTheDocument();
    expect(getRatingHistory).toHaveBeenCalledWith(SENDER);
  });

  it.each<[string, number, number, string]>([
    ['a loss', 1642.4, 1630.2, 'From 1642 to 1630, −12'],
    ['no change', 1630.4, 1630.2, 'From 1630 to 1630, +0'],
  ])('shows %s', async (_, before, after, text) => {
    vi.mocked(getRatingHistory).mockResolvedValue(history({ entries: [entry(9, before, after)] }));

    await show(confirmed());

    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it.each([
    [1, 'Ranked after 2 more rated singles matches'],
    [2, 'Ranked after 1 more rated singles match'],
  ])('says how far from a rank %i matches are', async (ratedMatches, text) => {
    vi.mocked(getRatingHistory).mockResolvedValue(history({ ratedMatches, provisional: true }));

    await show(confirmed());

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(getRankings).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'gives no rank under an older match (provisional %s)',
    async (provisional) => {
      const entries = [entry(9, 1500, 1520), entry(10, 1520, 1540)];
      vi.mocked(getRatingHistory).mockResolvedValue(history({ entries, provisional }));

      await show(confirmed());

      expect(await screen.findByText('From 1500 to 1520, +20')).toBeInTheDocument();
      expect(screen.queryByText(/Rank/)).not.toBeInTheDocument();
      expect(getRankings).not.toHaveBeenCalled();
    },
  );

  it('gives no rank to a player the board does not have', async () => {
    vi.mocked(getRankings).mockResolvedValue({ ...ranked, me: null });

    await show(confirmed());

    await screen.findByText('From 1630 to 1641, +11');
    expect(screen.queryByText(/Rank/)).not.toBeInTheDocument();
  });

  it('keeps the numbers when the rank cannot be loaded', async () => {
    vi.mocked(getRankings).mockRejectedValue(new ApiError(0, {}));

    await show(confirmed());

    expect(await screen.findByText("Your rank couldn't be loaded.")).toBeInTheDocument();
    expect(screen.getByText('From 1630 to 1641, +11')).toBeInTheDocument();
  });

  it('invents nothing where the change is missing', async () => {
    vi.mocked(getRatingHistory).mockResolvedValue(history({ entries: [] }));

    await show(confirmed());

    expect(
      await screen.findByText("There's no rating change to show for this match."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/From \d/)).not.toBeInTheDocument();
  });

  it('keeps the score while the change cannot be loaded, and can ask again', async () => {
    vi.mocked(getRatingHistory).mockRejectedValueOnce(new ApiError(0, {}));

    await show(confirmed());
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByRole('table')).toBeInTheDocument();

    await act(async () => fireEvent.click(retry));
    expect(await screen.findByText('From 1630 to 1641, +11')).toBeInTheDocument();
  });

  it('counts a settled one too', async () => {
    await show(confirmed({ status: 'RESOLVED' }));

    expect(await screen.findByText('From 1630 to 1641, +11')).toBeInTheDocument();
    expect(links()).toEqual(['Post a rematch', 'Find a game']);
  });

  it('shows no rating in doubles', async () => {
    await show(confirmed({ format: 'DOUBLES' }));

    expect(screen.getByText("Doubles don't change ratings.")).toBeInTheDocument();
    expect(screen.queryByText('Your rating')).not.toBeInTheDocument();
    expect(screen.queryByText('Counts toward your rating')).not.toBeInTheDocument();
    expect(getRatingHistory).not.toHaveBeenCalled();
    expect(links()).toEqual(['Post a rematch', 'Find a game']);
  });

  it('offers nothing to who did not play', async () => {
    await show(confirmed(), 8);

    expect(screen.queryByText('Your rating')).not.toBeInTheDocument();
    expect(getRatingHistory).not.toHaveBeenCalled();
    expect(links()).toEqual([]);
  });
});
