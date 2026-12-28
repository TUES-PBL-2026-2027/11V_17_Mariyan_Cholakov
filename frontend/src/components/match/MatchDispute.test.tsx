import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  getGroup,
  getMatch,
  getRatingHistory,
  resolveMatch,
  type GroupDetails,
  type MatchDetails,
} from '@/lib/api';
import { MatchScreen } from './MatchScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getGroup: vi.fn(),
  getMatch: vi.fn(),
  getRatingHistory: vi.fn(),
  resolveMatch: vi.fn(),
}));

const player = (userId: number, displayName: string) => ({ userId, displayName });
const IVAN = 1;
const STEFAN = 2;
const ADMIN = 9;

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
  dispute: DISPUTE,
  ...more,
});

const group = (myRole: GroupDetails['myRole']) =>
  ({ id: 3, name: 'Tuesday Tennis', myRole }) as GroupDetails;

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
  vi.mocked(getGroup).mockResolvedValue(group('MEMBER'));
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
  return screen.findByRole('heading', { level: 1, name: /Score|Settle/ });
}

const plain = (element: HTMLElement) => element.textContent.replaceAll('\u2060', '');
const said = () => plain(screen.getByRole('main'));
const steps = () => screen.getAllByRole('listitem').map((step) => step.textContent);
const press = (name: string) => act(async () => fireEvent.click(screen.getByText(name)));
const sheet = () => screen.getByRole('dialog');

describe('a disputed score', () => {
  it('tells the one who disputed it where it stands, from their side', async () => {
    await show(match(), STEFAN);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Score disputed');
    expect(steps()).toEqual([
      'You disputed the score',
      'Waiting for an admin of Tuesday Tennis',
      'Settled',
    ]);
    expect(screen.getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'step');
    expect(said()).toContain(
      "You say 4–6 6–2 7–5. Ivan sent 4–6 3–6. Ratings don't change until it's settled.",
    );
    expect(screen.getByText('I won the third.')).toBeInTheDocument();
    expect(screen.queryByText(/wins/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('tells the sender from the other side of the net', async () => {
    await show(match(), IVAN);

    expect(steps()[0]).toBe('Stefan disputed the score');
    expect(said()).toContain('Stefan says 6–4 2–6 5–7. You sent 6–4 6–3.');
  });

  it.each([
    ['DIDNT_PLAY', "Stefan says the match wasn't played. A group admin sent 6–4 6–3."],
    ['WRONG_SCORE', 'Stefan says the score is wrong.'],
    ['OTHER', 'Stefan has another objection.'],
  ] as const)('gives the reason %s where no score was proposed', async (reason, text) => {
    const dispute = { ...DISPUTE, reason, proposedSets: null };

    await show(match({ dispute, enteredBy: 7 }), 8);

    expect(said()).toContain(text);
  });

  it('names no group it cannot read, and says nothing of ratings in doubles', async () => {
    vi.mocked(getGroup).mockRejectedValue(new ApiError(404, {}));

    await show(match({ format: 'DOUBLES' }), STEFAN);

    expect(steps()[1]).toBe('Waiting for a group admin');
    expect(said()).not.toContain('Ratings');
  });

  it.each([
    ['KEPT_SCORE', 'A group admin settled a dispute and kept the score that was sent.'],
    ['USED_PROPOSAL', 'A group admin settled a dispute and used the corrected score.'],
  ] as const)('says afterwards what %s came to, without reading the group', async (to, text) => {
    const dispute = { ...DISPUTE, resolution: to };

    await show(match({ status: 'RESOLVED', dispute }), 8);

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(getGroup).not.toHaveBeenCalled();
  });
});

describe('settling a dispute', () => {
  beforeEach(() => {
    vi.mocked(getGroup).mockResolvedValue(group('ADMIN'));
  });

  const resolved = match({
    status: 'RESOLVED',
    sets: PROPOSED,
    winnerSide: 2,
    dispute: { ...DISPUTE, resolution: 'USED_PROPOSAL' },
  });

  it('shows the admin both claims and who won each', async () => {
    await show(match(), ADMIN);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settle a dispute');
    expect(screen.getByText("Tuesday Tennis · you're an admin")).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Ivan vs Stefan');
    expect(screen.getByText("Scores list Ivan's games first.")).toBeInTheDocument();
    expect(said()).toContain('Ivan sent6–4 6–3Ivan wins 2–0');
    expect(said()).toContain('Stefan saysThe score is wrong6–4 2–6 5–7Stefan wins 2–1');
    const actions = screen.getAllByRole('button').map((button) => button.textContent);
    expect(actions).toEqual(["Use Stefan's score", "Keep Ivan's score", 'Void the match']);
  });

  it('offers no score to use where none was proposed', async () => {
    const dispute = { ...DISPUTE, reason: 'DIDNT_PLAY' as const, proposedSets: null };

    await show(match({ dispute, enteredBy: 7 }), ADMIN);

    expect(said()).toContain('A group admin sent');
    const actions = screen.getAllByRole('button').map((button) => button.textContent);
    expect(actions).toEqual(['Keep the sent score', 'Void the match']);
  });

  it('writes an admin who played as "you"', async () => {
    await show(match(), IVAN);

    expect(screen.getByRole('button', { name: 'Keep your score' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('You vs Stefan');
    expect(screen.getByText("Scores list your side's games first.")).toBeInTheDocument();
  });

  it.each([
    [
      "Use Stefan's score",
      "The match counts as 6–4 2–6 5–7. Stefan wins. Ratings change now. This can't be undone.",
    ],
    [
      "Keep Ivan's score",
      "The match counts as 6–4 6–3. Ivan wins. Ratings change now. This can't be undone.",
    ],
    ['Void the match', "The match won't count and nobody's rating changes. This can't be undone."],
  ])('asks first what follows from "%s"', async (action, text) => {
    await show(match(), ADMIN);

    await press(action);

    expect(plain(sheet())).toContain(text);
    expect(resolveMatch).not.toHaveBeenCalled();
  });

  it('claims no ratings in doubles', async () => {
    await show(match({ format: 'DOUBLES' }), ADMIN);

    await press("Keep Ivan's score");

    expect(plain(sheet())).not.toContain('Ratings');
  });

  it('takes no confirmation in the moment the question appears, then shows the result', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(resolveMatch).mockResolvedValue(resolved);
    await show(match(), ADMIN);
    await press("Use Stefan's score");
    const confirm = () => within(sheet()).getByRole('button', { name: 'Use this score' });

    await act(async () => fireEvent.click(confirm()));
    expect(resolveMatch).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(1000));
    await act(async () => fireEvent.click(confirm()));
    vi.useRealTimers();

    expect(resolveMatch).toHaveBeenCalledWith(9, 'USED_PROPOSAL');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Score confirmed');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  async function settle(action: string, confirm: string) {
    await show(match(), ADMIN);
    await press(action);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    await act(async () => fireEvent.click(within(sheet()).getByRole('button', { name: confirm })));
  }

  it('says so when another admin was faster', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(resolveMatch).mockRejectedValue(new ApiError(409, {}));
    vi.mocked(getMatch).mockResolvedValue(match({ status: 'VOIDED' }));

    await settle('Void the match', 'Void the match');
    vi.useRealTimers();

    expect(screen.getByText('Another admin already settled this dispute.')).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it("keeps the server's sentence when it refuses", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const detail = 'Only an admin of the group can do this';
    vi.mocked(resolveMatch).mockRejectedValue(new ApiError(403, { detail }));

    await settle("Keep Ivan's score", 'Keep this score');
    vi.useRealTimers();

    expect(within(sheet()).getByRole('alert')).toHaveTextContent(detail);
  });
});
