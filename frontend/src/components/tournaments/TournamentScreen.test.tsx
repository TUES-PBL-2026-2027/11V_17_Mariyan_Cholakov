import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  confirmTournamentMatch,
  deleteTournament,
  enterTournament,
  enterTournamentResult,
  getBracket,
  getTournament,
  giveWalkover,
  makeDraw,
  moveTournamentMatch,
  type Bracket,
  type MatchDetails,
  type TournamentDetails,
} from '@/lib/api';
import { fivePlayers, tournament } from './fixtures';
import { MatchRows } from './MatchRows';
import { placedMatches } from './draw';
import { TournamentMatchScreen } from './TournamentMatchScreen';
import { TournamentScreen } from './TournamentScreen';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/tournaments/8',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getTournament: vi.fn(),
  getBracket: vi.fn(),
  enterTournament: vi.fn(),
  enterTournamentResult: vi.fn(),
  confirmTournamentMatch: vi.fn(),
  deleteTournament: vi.fn(),
  giveWalkover: vi.fn(),
  makeDraw: vi.fn(),
  moveTournamentMatch: vi.fn(),
}));

const EMPTY: Bracket = { rounds: [], standings: null, myNextMatchId: null };
const OPEN: Partial<TournamentDetails> = { status: 'OPEN', entered: false, entrantCount: 0 };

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

beforeEach(() => vi.resetAllMocks());

function show(shown: TournamentDetails, bracket: Bracket, viewer = 1, matchId?: string) {
  vi.mocked(getTournament).mockResolvedValue(shown);
  vi.mocked(getBracket).mockResolvedValue(bracket);
  const account = { id: viewer, email: 'x@example.com', displayName: 'Ana' };
  render(
    <PlayerProvider player={{ account, profile: null }}>
      {matchId ? <TournamentMatchScreen id="8" matchId={matchId} /> : <TournamentScreen id="8" />}
    </PlayerProvider>,
  );
}

const button = (name: string) => screen.queryByRole('button', { name });

describe('an open tournament', () => {
  it('offers only what the server allows', async () => {
    show(tournament({ ...OPEN, canEnter: true }), EMPTY);

    expect(await screen.findByRole('button', { name: 'Enter' })).toBeInTheDocument();
    expect(button('Withdraw')).not.toBeInTheDocument();
    expect(button('Make the draw')).not.toBeInTheDocument();
    expect(button('Delete tournament')).not.toBeInTheDocument();
  });

  it('gives an admin the draw and deleting', async () => {
    show(tournament({ ...OPEN, canManage: true, canDelete: true }), EMPTY);

    expect(await screen.findByRole('button', { name: 'Make the draw' })).toBeInTheDocument();
    expect(button('Delete tournament')).toBeInTheDocument();
    expect(button('Enter')).not.toBeInTheDocument();
  });

  it('offers deleting by its own permission', async () => {
    show(tournament({ ...OPEN, canManage: true }), EMPTY);

    await screen.findByRole('button', { name: 'Make the draw' });
    expect(button('Delete tournament')).not.toBeInTheDocument();
  });

  it('says it is full where entering would be', async () => {
    show(tournament({ ...OPEN, full: true }), EMPTY);

    expect(await screen.findByText('This tournament is full.')).toBeInTheDocument();
    expect(button('Enter')).not.toBeInTheDocument();
  });

  it('reads again when the draw is refused', async () => {
    vi.mocked(makeDraw).mockRejectedValue(new ApiError(409, { detail: 'Not enough players' }));
    show(tournament({ ...OPEN, canManage: true }), EMPTY);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Make the draw' }));
    const sheet = screen.getByRole('dialog');
    await user.click(within(sheet).getByRole('button', { name: 'Make the draw' }));

    expect(await within(sheet).findByText('Not enough players.')).toBeInTheDocument();
    expect(getTournament).toHaveBeenCalledTimes(2);
  });

  it('moves focus to the title once the draw is made', async () => {
    vi.mocked(makeDraw).mockResolvedValue(fivePlayers());
    show(tournament({ ...OPEN, canManage: true }), EMPTY);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Make the draw' }));
    vi.mocked(getTournament).mockResolvedValue(tournament());
    vi.mocked(getBracket).mockResolvedValue(fivePlayers());
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Make the draw' }),
    );

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('turns to withdrawing after entering', async () => {
    vi.mocked(enterTournament).mockResolvedValue(tournament({ status: 'OPEN', entered: true }));
    show(tournament({ ...OPEN, canEnter: true }), EMPTY);

    await userEvent.click(await screen.findByRole('button', { name: 'Enter' }));

    expect(await screen.findByRole('button', { name: 'Withdraw' })).toBeInTheDocument();
  });
});

describe('a drawn tournament', () => {
  it('shows the rounds in order, with your next match', async () => {
    show(tournament(), fivePlayers());

    const headings = await screen.findAllByRole('heading', { level: 2 });

    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Quarterfinals',
      'Semifinals',
      'Final',
    ]);
    const next = screen.getByRole('link', { name: /Your next match/ });
    expect(next).toHaveAttribute('href', '/tournaments/8/matches/3');
    expect(next).toHaveTextContent('vs Winner of Georgi / Deni');
  });

  it('says a whole match in its name', async () => {
    const bracket = fivePlayers();
    Object.assign(bracket.rounds[1]!.matches[1]!, { winnerId: 3, walkover: true });

    show(tournament(), bracket);

    expect(
      await screen.findByRole('link', {
        name: 'Semifinal 2. Boris, Seed 2 vs Vera, Seed 3. Vera goes through. Walkover',
      }),
    ).toBeInTheDocument();
  });

  it('can still be deleted where the server says so', async () => {
    show(tournament({ canDelete: true }), fivePlayers());

    expect(await screen.findByRole('button', { name: 'Delete tournament' })).toBeInTheDocument();
  });

  it('shows the points of a tiebreak, and says them', async () => {
    const bracket = fivePlayers();
    const set = { games1: 7, games2: 6, tiebreak1: 7, tiebreak2: 4, matchTiebreak: false };
    Object.assign(bracket.rounds[1]!.matches[1]!, { winnerId: 2, sets: [set] });

    show(tournament(), bracket);

    const card = await screen.findByRole('link', { name: /7–6, tiebreak 4\. Boris wins/ });
    expect(within(card).getByText('4', { selector: 'sup' })).toBeInTheDocument();
  });

  it.each([
    [2, 'Boris You vs Vera'],
    [3, 'Boris vs Vera You'],
  ])('puts the mark beside the name of player %i', (viewerId, row) => {
    const bracket = fivePlayers();
    const context = { bracket, tournamentId: 8, viewerId, withDay: false };
    const matches = placedMatches(bracket).filter(({ match }) => match.id === 2);

    render(<MatchRows matches={matches} context={context} />);

    expect(screen.getByRole('link')).toHaveTextContent(row);
  });

  it('names the winner of a finished one', async () => {
    const winner = { userId: 3, displayName: 'Vera' };

    show(tournament({ status: 'FINISHED', winner }), fivePlayers());

    const label = await screen.findByText('Winner', { exact: true });
    expect(within(label.parentElement!).getByText('Vera')).toBeInTheDocument();
  });
});

describe('a match whose time is now', () => {
  it('is marked in the header and on its card, over the mark for yours', async () => {
    const bracket = fivePlayers();
    Object.assign(bracket.rounds[0]!.matches[0]!, { live: true });

    show(tournament(), bracket, 5);

    const card = await screen.findByRole('link', { name: /^Quarterfinal 2\..*\. Live\./ });
    expect(card).toHaveTextContent('Live');
    expect(card).toHaveClass('ring-ink');
    expect(card).not.toHaveClass('ring-btn');
    expect(screen.getByRole('banner')).toHaveTextContent('Live');
  });
});

describe('a tournament match', () => {
  const mine = () => {
    const bracket = fivePlayers();
    Object.assign(bracket.rounds[0]!.matches[0]!, { canEnterResult: true });
    return bracket;
  };

  it('sends the score with the caller first', async () => {
    vi.mocked(enterTournamentResult).mockResolvedValue({ id: 9 } as MatchDetails);
    show(tournament(), mine(), 5, '4');
    const user = userEvent.setup();
    await screen.findByRole('table');

    for (const digit of ['6', '3', '6', '2']) {
      await user.click(screen.getByRole('button', { name: digit }));
    }
    await user.click(screen.getByRole('button', { name: 'Send to Georgi' }));

    expect(enterTournamentResult).toHaveBeenCalledWith(8, 4, [
      expect.objectContaining({ games1: 6, games2: 3 }),
      expect.objectContaining({ games1: 6, games2: 2 }),
    ]);
  });

  it('links a waiting score to its match, and offers nothing the server does not', async () => {
    const bracket = fivePlayers();
    Object.assign(bracket.rounds[0]!.matches[0]!, {
      matchId: 9,
      matchStatus: 'AWAITING_CONFIRMATION',
      canOpenScore: true,
    });

    show(tournament(), bracket, 5, '4');

    expect(await screen.findByRole('link', { name: 'Open the score' })).toHaveAttribute(
      'href',
      '/matches/9',
    );
    expect(screen.getByText('This score is waiting to be confirmed.')).toBeInTheDocument();
    for (const name of ['Confirm score', 'Give a walkover', 'Change court or time']) {
      expect(button(name)).not.toBeInTheDocument();
    }
  });

  it('does not link a score the viewer may not read', async () => {
    const bracket = fivePlayers();
    Object.assign(bracket.rounds[0]!.matches[0]!, { matchId: 9, matchStatus: 'CONFIRMED' });

    show(tournament(), bracket, 1, '4');

    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('link', { name: 'Open the score' })).not.toBeInTheDocument();
  });

  it('can be sent again when the screen cannot be read after sending', async () => {
    vi.mocked(enterTournamentResult).mockResolvedValue({ id: 9 } as MatchDetails);
    show(tournament(), mine(), 5, '4');
    const user = userEvent.setup();
    await screen.findByRole('table');
    vi.mocked(getBracket).mockRejectedValue(new ApiError(0, {}));

    for (const digit of ['6', '3', '6', '2']) {
      await user.click(screen.getByRole('button', { name: digit }));
    }
    const send = screen.getByRole('button', { name: 'Send to Georgi' });
    await user.click(send);

    await waitFor(() => expect(getBracket).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(send).not.toHaveAttribute('aria-busy'));
  });

  it('moves focus to the title once the score is sent', async () => {
    vi.mocked(enterTournamentResult).mockResolvedValue({ id: 9 } as MatchDetails);
    show(tournament(), mine(), 5, '4');
    const user = userEvent.setup();
    await screen.findByRole('table');
    vi.mocked(getBracket).mockResolvedValue(fivePlayers());

    for (const digit of ['6', '3', '6', '2']) {
      await user.click(screen.getByRole('button', { name: digit }));
    }
    await user.click(screen.getByRole('button', { name: 'Send to Georgi' }));

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('keeps the admin actions out of the form and above its button', async () => {
    const bracket = mine();
    Object.assign(bracket.rounds[0]!.matches[0]!, { canMove: true });
    show(tournament(), bracket, 5, '4');

    const move = await screen.findByRole('button', { name: 'Change court or time' });
    const send = screen.getByRole('button', { name: 'Send to Georgi' });

    expect(move.closest('form')).toBeNull();
    expect(move.compareDocumentPosition(send)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('says so for a match that is not in the draw', async () => {
    show(tournament(), fivePlayers(), 1, '999');

    expect(
      await screen.findByRole('heading', { name: "This match isn't available" }),
    ).toBeInTheDocument();
  });
});

describe("an admin's actions on a match", () => {
  const allowed = (flag: 'canConfirm' | 'canGiveWalkover' | 'canMove') => {
    const bracket = fivePlayers();
    Object.assign(bracket.rounds[0]!.matches[0]!, { [flag]: true });
    return bracket;
  };
  const refusal = () => new ApiError(409, { detail: 'This match has moved on' });

  const ACTIONS = [
    {
      flag: 'canConfirm',
      call: confirmTournamentMatch,
      run: async (user: UserEvent) => {
        await user.click(await screen.findByRole('button', { name: 'Confirm score' }));
      },
    },
    {
      flag: 'canGiveWalkover',
      call: giveWalkover,
      run: async (user: UserEvent) => {
        await user.click(await screen.findByRole('button', { name: 'Give a walkover' }));
        await user.click(screen.getByRole('radio', { name: 'Georgi' }));
        await user.click(screen.getByRole('button', { name: 'Give walkover' }));
      },
    },
    {
      flag: 'canMove',
      call: moveTournamentMatch,
      run: async (user: UserEvent) => {
        await user.click(await screen.findByRole('button', { name: 'Change court or time' }));
        await user.click(screen.getByRole('button', { name: 'Save' }));
      },
    },
  ] as const;

  it.each(ACTIONS)('keeps why $flag was refused once it is gone', async ({ flag, call, run }) => {
    vi.mocked(call).mockRejectedValue(refusal());
    show(tournament(), allowed(flag), 1, '4');
    const user = userEvent.setup();
    await screen.findByRole('heading', { level: 1 });
    vi.mocked(getBracket).mockResolvedValue(fivePlayers());

    await run(user);

    expect(await screen.findByText('This match has moved on.')).toBeInTheDocument();
    expect(getBracket).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it.each(ACTIONS)('moves focus to the title after $flag', async ({ flag, call, run }) => {
    vi.mocked(call).mockResolvedValue(undefined as never);
    show(tournament(), allowed(flag), 1, '4');
    const user = userEvent.setup();
    await screen.findByRole('heading', { level: 1 });
    const after = fivePlayers();
    Object.assign(after.rounds[0]!.matches[0]!, { courtLabel: 'Court 9' });
    vi.mocked(getBracket).mockResolvedValue(after);

    await run(user);

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('asks for a court by name', async () => {
    const problem = { field: 'courtLabel', code: 'NotBlank', message: 'must not be blank' };
    vi.mocked(moveTournamentMatch).mockRejectedValue(new ApiError(400, { errors: [problem] }));
    show(tournament(), allowed('canMove'), 1, '4');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Change court or time' }));
    await user.clear(screen.getByRole('textbox', { name: 'Court' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Name the court.')).toBeInTheDocument();
  });
});

describe('a refused action', () => {
  const taken = () => new ApiError(409, { detail: 'That court is taken at that time' });
  const movable = () => {
    const bracket = fivePlayers();
    Object.assign(bracket.rounds[0]!.matches[0]!, { canMove: true });
    return bracket;
  };

  it('says why a move was refused once, in its sheet, and no longer after Cancel', async () => {
    vi.mocked(moveTournamentMatch).mockRejectedValue(taken());
    show(tournament(), movable(), 1, '4');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Change court or time' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    const said = await screen.findByText('That court is taken at that time.');
    expect(said.closest('dialog')).toBe(screen.getByRole('dialog'));
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    // jsdom keeps what a closed dialog holds; only what is outside one is still on the screen.
    const onPage = screen
      .queryAllByText('That court is taken at that time.')
      .filter((one) => !one.closest('dialog'));
    expect(onPage).toEqual([]);
  });

  it('moves focus to the title when the last place went', async () => {
    vi.mocked(enterTournament).mockRejectedValue(
      new ApiError(409, { detail: 'The tournament is full' }),
    );
    show(tournament({ ...OPEN, canEnter: true }), EMPTY);
    const user = userEvent.setup();
    const enter = await screen.findByRole('button', { name: 'Enter' });
    vi.mocked(getTournament).mockResolvedValue(tournament({ ...OPEN, full: true }));

    await user.click(enter);

    expect(await screen.findByText('The tournament is full.')).toBeInTheDocument();
    expect(enter).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it.each(['OPEN', 'RUNNING'] as const)(
    'reads again after a refused delete, and keeps why, from %s',
    async (status) => {
      vi.mocked(deleteTournament).mockRejectedValue(
        new ApiError(409, { detail: 'A match has been played' }),
      );
      show(tournament({ ...OPEN, canDelete: true }), EMPTY);
      const user = userEvent.setup();
      await user.click(await screen.findByRole('button', { name: 'Delete tournament' }));
      vi.mocked(getTournament).mockResolvedValue(tournament({ status, canDelete: false }));

      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete tournament' }),
      );

      expect(await screen.findByText('A match has been played.')).toBeInTheDocument();
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(button('Delete tournament')).not.toBeInTheDocument();
      expect(getTournament).toHaveBeenCalledTimes(2);
      await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
    },
  );
});

describe('the date of the draw', () => {
  async function openSheet(today: string, startsOn = '2027-01-05') {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(today));
    show(tournament({ ...OPEN, canManage: true, startsOn }), EMPTY);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Make the draw' }));
    const sheet = within(screen.getByRole('dialog'));
    const submit = () => user.click(sheet.getByRole('button', { name: 'Make the draw' }));
    return { sheet, submit };
  }

  afterEach(() => void vi.useRealTimers());

  it('starts as the tournament’s and is sent with the draw', async () => {
    vi.mocked(makeDraw).mockResolvedValue(fivePlayers());
    const { sheet, submit } = await openSheet('2026-12-29T10:00:00Z');
    expect(sheet.getByLabelText('Start date')).toHaveValue('2027-01-05');
    fireEvent.change(sheet.getByLabelText('Start date'), { target: { value: '2027-01-09' } });

    await submit();

    expect(vi.mocked(makeDraw).mock.calls[0]![1]).toMatchObject({ startsOn: '2027-01-09' });
  });

  it('is today in Sofia once the tournament’s has passed', async () => {
    // Already the 7th in Sofia.
    const { sheet } = await openSheet('2027-01-06T22:30:00Z');

    expect(sheet.getByLabelText('Start date')).toHaveValue('2027-01-07');
    expect(sheet.getByLabelText('Start date')).toHaveAttribute('min', '2027-01-07');
  });

  it('cannot be left empty', async () => {
    const { sheet } = await openSheet('2026-12-29T10:00:00Z');

    fireEvent.change(sheet.getByLabelText('Start date'), { target: { value: '' } });

    expect(sheet.getByRole('button', { name: 'Make the draw' })).toBeDisabled();
  });

  it('says what to change when the first match would be in the past', async () => {
    const detail = 'The first match would start in the past';
    vi.mocked(makeDraw).mockRejectedValue(new ApiError(409, { detail }));
    const { sheet, submit } = await openSheet('2027-01-05T12:00:00Z');

    await submit();

    expect(await sheet.findByRole('alert')).toHaveTextContent(
      'The first match would start in the past. Pick a later date or time.',
    );
  });
});
