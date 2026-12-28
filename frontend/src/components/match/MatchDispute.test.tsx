import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  acceptDispute,
  ApiError,
  getMatch,
  getRatingHistory,
  rejectDispute,
  type MatchDetails,
} from '@/lib/api';
import { MatchScreen } from './MatchScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  acceptDispute: vi.fn(),
  getMatch: vi.fn(),
  getRatingHistory: vi.fn(),
  rejectDispute: vi.fn(),
}));

const player = (userId: number, displayName: string) => ({ userId, displayName });
const IVAN = 1;
const STEFAN = 2;
const PETAR = 3;
const DANA = 4;
const BYSTANDER = 8;
const WHEN = 'Thu 24 Dec at 18:00';
const PAIRS = {
  format: 'DOUBLES' as const,
  side1: [player(IVAN, 'Ivan'), player(PETAR, 'Petar')],
  side2: [player(STEFAN, 'Stefan'), player(DANA, 'Dana')],
};

const set = (games1: number, games2: number) => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
});
// Ivan is side 1 and sent the score; Stefan disputes it with one of his own.
const SENT = [set(6, 4), set(6, 3)];
const PROPOSED = [set(6, 4), set(2, 6), set(5, 7)];

const DISPUTE = {
  reason: 'WRONG_SCORE' as const,
  comment: 'I won the third.',
  proposedSets: PROPOSED,
  raisedBy: STEFAN,
  resolution: null,
  resolvedAt: null,
};

const match = (more: Partial<MatchDetails> = {}): MatchDetails => ({
  id: 9,
  source: 'PAST_RESULT',
  format: 'SINGLES',
  status: 'DISPUTED',
  playedAt: '2026-11-17T16:00:00Z',
  groupId: 3,
  gamePostId: null,
  enteredBy: IVAN,
  side1: [player(IVAN, 'Ivan')],
  side2: [player(STEFAN, 'Stefan')],
  sets: SENT,
  winnerSide: 1,
  confirmDeadline: '2026-12-24T16:00:00Z',
  confirmedAt: null,
  canAnswer: false,
  canAnswerDispute: false,
  dispute: DISPUTE,
  ...more,
});
const answerable = (more: Partial<MatchDetails> = {}) => match({ canAnswerDispute: true, ...more });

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
  vi.mocked(getRatingHistory).mockReturnValue(new Promise(() => {}));
});

function show(shown: MatchDetails, viewer: number) {
  vi.mocked(getMatch).mockResolvedValueOnce(shown);
  const account = { id: viewer, email: 'x@example.com', displayName: 'X' };
  render(
    <PlayerProvider player={{ account, profile: null }}>
      <MatchScreen id="9" />
    </PlayerProvider>,
  );
  return screen.findByRole('heading', { level: 1, name: /Score|Answer|counted/ });
}

const plain = (element: HTMLElement) => element.textContent.replaceAll('\u2060', '');
const said = () => plain(screen.getByRole('main'));
const title = () => screen.getByRole('heading', { level: 1 });
const steps = () => screen.getAllByRole('listitem').map((step) => step.textContent);
const press = (name: string) => act(async () => fireEvent.click(screen.getByText(name)));
const sheet = () => screen.getByRole('dialog');

describe('a disputed score', () => {
  it('tells the one who disputed it that the answer is not theirs', async () => {
    await show(match(), STEFAN);

    expect(title()).toHaveTextContent('Score disputed');
    expect(steps()).toEqual(['You disputed the score', 'Waiting for Ivan', 'Settled']);
    expect(screen.getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'step');
    expect(said()).toContain(
      "You say 4–6 6–2 7–5. Ivan sent 4–6 3–6. Ratings don't change until it's settled.",
    );
    expect(said()).toContain(
      `Only Ivan can accept or reject the new score. Without an answer, it counts on ${WHEN}.`,
    );
    expect(screen.getByText('I won the third.')).toBeInTheDocument();
    expect(screen.queryByText(/wins/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Accept|Reject/ })).not.toBeInTheDocument();
  });

  it('names both players of the pair that has to answer', async () => {
    await show(match(PAIRS), DANA);

    expect(steps()).toEqual(['Stefan disputed the score', 'Waiting for Ivan and Petar', 'Settled']);
    expect(said()).not.toContain('Ratings');
  });

  it('tells a bystander the same, with the sender who did not play', async () => {
    await show(match({ enteredBy: 7 }), BYSTANDER);

    expect(steps()[1]).toBe('Waiting for Ivan');
    expect(said()).toContain('Stefan says 6–4 2–6 5–7. A group admin sent 6–4 6–3.');
  });
});

describe('after a dispute', () => {
  const settled = (more: Partial<MatchDetails>) => match({ canAnswerDispute: false, ...more });

  it.each([
    ['USED_PROPOSAL', 'The score was corrected after a dispute.'],
    ['KEPT_SCORE', 'A dispute was settled. This is the score that counts.'],
  ] as const)('says what %s came to', async (resolution, text) => {
    const dispute = { ...DISPUTE, resolution };

    await show(settled({ status: 'RESOLVED', dispute }), BYSTANDER);

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it.each([
    ['WRONG_SCORE', IVAN, "The players didn't agree on a score, so the match doesn't count."],
    ['DIDNT_PLAY', IVAN, "Stefan said the match wasn't played, so it doesn't count."],
    ['DIDNT_PLAY', STEFAN, "You said the match wasn't played, so it doesn't count."],
    ['OTHER', IVAN, "This match doesn't count."],
  ] as const)('says why %s does not count, to player %i', async (reason, viewer, text) => {
    const dispute = { ...DISPUTE, reason, resolution: 'VOIDED' as const };

    await show(settled({ status: 'VOIDED', dispute }), viewer);

    expect(title()).toHaveTextContent('Match not counted');
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByText('I won the third.')).toBeInTheDocument();
  });
});

describe('answering a dispute', () => {
  const accepted = match({
    status: 'RESOLVED',
    sets: PROPOSED,
    winnerSide: 2,
    dispute: { ...DISPUTE, resolution: 'USED_PROPOSAL' },
  });

  it('shows both scores, who won each and when silence accepts', async () => {
    await show(answerable(), IVAN);

    expect(title()).toHaveTextContent('Answer a dispute');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('You vs Stefan');
    expect(screen.getByText("Scores list your side's games first.")).toBeInTheDocument();
    expect(said()).toContain('You sent6–4 6–3You win 2–0');
    expect(said()).toContain('Stefan says6–4 2–6 5–7Stefan wins 2–1');
    expect(screen.getByText('I won the third.')).toBeInTheDocument();
    expect(
      screen.getByText(`If you don't answer, Stefan's score counts on ${WHEN}.`),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Accept Stefan's score" })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Reject Stefan's score" })).toBeInTheDocument();
  });

  it.each([
    ["the sender's partner", IVAN, 'Ivan sent'],
    ['a group admin', 7, 'A group admin sent'],
  ])('names %s as who sent it', async (_, enteredBy, heading) => {
    await show(answerable({ ...PAIRS, enteredBy }), PETAR);

    expect(screen.getByRole('heading', { level: 3, name: heading })).toBeInTheDocument();
  });

  it.each([
    [
      "Accept Stefan's score",
      "The match counts as 6–4 2–6 5–7. Stefan wins. Ratings change now. This can't be undone.",
    ],
    [
      "Reject Stefan's score",
      "The match won't count and nobody's rating changes. It is counted on both players' profiles as a match without an agreed score. This can't be undone.",
    ],
  ])('asks first what follows from "%s"', async (action, text) => {
    await show(answerable(), IVAN);

    await press(action);

    expect(plain(sheet())).toContain(text);
    expect(acceptDispute).not.toHaveBeenCalled();
    expect(rejectDispute).not.toHaveBeenCalled();
  });

  it('claims no ratings in doubles', async () => {
    await show(answerable(PAIRS), IVAN);

    await press("Reject Stefan's score");

    expect(plain(sheet())).toContain("on all four players' profiles");
    expect(plain(sheet())).not.toContain('rating');
  });

  it('takes no confirmation in the moment the question appears, then shows the result', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(acceptDispute).mockResolvedValue(accepted);
    await show(answerable(), IVAN);
    await press("Accept Stefan's score");
    const confirm = () => within(sheet()).getByRole('button', { name: 'Accept this score' });

    await act(async () => fireEvent.click(confirm()));
    expect(acceptDispute).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(1000));
    await act(async () => fireEvent.click(confirm()));
    vi.useRealTimers();

    expect(acceptDispute).toHaveBeenCalledWith(9);
    expect(title()).toHaveTextContent('Score confirmed');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  async function answer(action: string, confirm: string) {
    await show(answerable(), IVAN);
    await press(action);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    await act(async () => fireEvent.click(within(sheet()).getByRole('button', { name: confirm })));
  }

  it('shows the match as not counted once rejected', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const dispute = { ...DISPUTE, resolution: 'VOIDED' as const };
    vi.mocked(rejectDispute).mockResolvedValue(match({ status: 'VOIDED', dispute }));

    await answer("Reject Stefan's score", 'Reject this score');
    vi.useRealTimers();

    expect(rejectDispute).toHaveBeenCalledWith(9);
    expect(title()).toHaveTextContent('Match not counted');
  });

  it('reads it again and says so when it changed first', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(rejectDispute).mockRejectedValue(new ApiError(409, {}));
    vi.mocked(getMatch).mockResolvedValue(accepted);

    await answer("Reject Stefan's score", 'Reject this score');
    vi.useRealTimers();

    expect(screen.getByText('This dispute changed before your answer arrived.')).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it("keeps the server's sentence when it refuses", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const detail = 'Only a player from the other side can accept or reject the proposed score';
    vi.mocked(acceptDispute).mockRejectedValue(new ApiError(403, { detail }));

    await answer("Accept Stefan's score", 'Accept this score');
    vi.useRealTimers();

    expect(within(sheet()).getByRole('alert')).toHaveTextContent(detail);
  });
});
