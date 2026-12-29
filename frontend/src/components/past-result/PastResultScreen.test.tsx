import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  addPastResult,
  ApiError,
  getGroup,
  listMembers,
  type GroupDetails,
  type MatchDetails,
  type Member,
} from '@/lib/api';
import { PastResultScreen } from './PastResultScreen';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  addPastResult: vi.fn(),
  getGroup: vi.fn(),
  listMembers: vi.fn(),
}));

const ADMIN = 1;
const IVAN = 2;
const STEFAN = 3;

const member = (userId: number, displayName: string): Member => ({
  userId,
  displayName,
  role: userId === ADMIN ? 'ADMIN' : 'MEMBER',
  joinedAt: '2026-11-01T10:00:00Z',
});
const MEMBERS = [member(ADMIN, 'Ana'), member(STEFAN, 'Stefan'), member(IVAN, 'Ivan')];

const group = (myRole: GroupDetails['myRole']) =>
  ({ id: 3, name: 'Tuesday Tennis', inviteCode: 'abc', myRole }) as GroupDetails;

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T13:00:00Z') });
  vi.mocked(getGroup).mockResolvedValue(group('ADMIN'));
  vi.mocked(listMembers).mockResolvedValue(MEMBERS);
});

afterEach(() => {
  vi.useRealTimers();
});

async function show() {
  const account = { id: ADMIN, email: 'a@example.com', displayName: 'Ana' };
  render(
    <PlayerProvider player={{ account, profile: null }}>
      <PastResultScreen id="3" />
    </PlayerProvider>,
  );
  await act(async () => {});
}

const select = (number: number) =>
  screen.getByRole<HTMLSelectElement>('combobox', { name: `Player ${number}` });
const choose = (number: number, userId: number) =>
  fireEvent.change(select(number), { target: { value: String(userId) } });
const date = () => screen.getByLabelText<HTMLInputElement>('Date');
const pick = (day: string) => fireEvent.change(date(), { target: { value: day } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const send = () => act(async () => press('Add result'));
const offered = (number: number) =>
  within(select(number))
    .getAllByRole('option')
    .map((option) => option.textContent);

function score(first = 'Ivan', second = 'Stefan') {
  for (const [name, set, games] of [
    [first, 1, 6],
    [second, 1, 4],
    [first, 2, 6],
    [second, 2, 2],
  ] as const) {
    press(`${name}, set ${set}, empty`);
    press(String(games));
  }
}

function fill() {
  choose(1, IVAN);
  choose(2, STEFAN);
  pick('2026-12-20');
  score();
}

const games = (games1: number, games2: number) => ({
  games1,
  games2,
  tiebreak1: null,
  tiebreak2: null,
  matchTiebreak: false,
});

const refuse = (status: number, detail: string) =>
  vi.mocked(addPastResult).mockRejectedValueOnce(new ApiError(status, { detail }));

describe('who can use it', () => {
  it('tells a member that only an admin can, with the way back and no form', async () => {
    vi.mocked(getGroup).mockResolvedValue(group('MEMBER'));

    await show();

    expect(screen.getByText('Only an admin can add past results')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to the group' }).getAttribute('href')).toBe(
      '/groups/3?tab=players',
    );
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(listMembers).not.toHaveBeenCalled();
  });

  it('says a group of one needs a second player, with the invite link', async () => {
    vi.mocked(listMembers).mockResolvedValue([MEMBERS[0]!]);

    await show();

    expect(screen.getByText('It takes two players')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('shows a group that is not there as not available', async () => {
    vi.mocked(getGroup).mockRejectedValue(new ApiError(404, {}));

    await show();

    expect(screen.getByText("This group isn't available")).toBeTruthy();
  });
});

describe('the players', () => {
  it('starts with nobody, lists members by name and offers each only once', async () => {
    await show();
    expect(select(1).value).toBe('');
    expect(offered(1)).toEqual(['Choose', 'Ana', 'Ivan', 'Stefan']);

    choose(1, IVAN);

    expect(offered(2)).toEqual(['Choose', 'Ana', 'Stefan']);
  });

  it('offers both of two members who share a name, and sends the chosen one', async () => {
    const twins = [MEMBERS[0]!, member(IVAN, 'Ivan'), member(STEFAN, 'Ivan')];
    vi.mocked(listMembers).mockResolvedValue(twins);
    vi.mocked(addPastResult).mockResolvedValue({ id: 12 } as MatchDetails);
    await show();
    expect(offered(1)).toEqual(['Choose', 'Ana', 'Ivan', 'Ivan']);

    choose(1, STEFAN);
    choose(2, ADMIN);
    pick('2026-12-20');
    score('Ivan', 'Ana');
    await send();

    expect(vi.mocked(addPastResult).mock.calls[0]![1]).toMatchObject({
      side1: [STEFAN],
      side2: [ADMIN],
    });
  });

  it('names the rows after the chosen players, the admin by name too', async () => {
    await show();
    expect(screen.getByRole('button', { name: 'Player 1, set 1, empty' })).toBeTruthy();

    choose(1, ADMIN);

    expect(screen.getByRole('button', { name: 'Ana, set 1, empty' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^You/ })).toBeNull();
  });

  it('says who is asked to answer', async () => {
    await show();
    expect(screen.getByText(/^Whoever lost gets a notification/)).toBeTruthy();

    choose(1, ADMIN);
    expect(screen.getByText(/^The other player gets a notification/)).toBeTruthy();

    choose(2, STEFAN);
    expect(screen.getByText(/^Stefan gets a notification.*in 48 hours/)).toBeTruthy();
  });

  it('keeps a digit typed on a list out of the score', async () => {
    await show();

    fireEvent.keyDown(select(1), { key: '6' });

    expect(screen.getByRole('button', { name: 'Player 1, set 1, empty' })).toBeTruthy();
  });
});

describe('what is missing', () => {
  it('asks for the players, the day and the score in that order, with focus on each', async () => {
    await show();
    await send();
    expect(screen.getByRole('alert').textContent).toBe('Choose the first player.');
    expect(document.activeElement).toBe(select(1));

    choose(1, IVAN);
    await send();
    expect(screen.getByRole('alert').textContent).toBe('Choose the second player.');
    expect(document.activeElement).toBe(select(2));

    choose(2, STEFAN);
    await send();
    expect(screen.getByRole('alert').textContent).toBe('Choose the day it was played.');
    expect(document.activeElement).toBe(date());

    pick('2025-12-28');
    await send();
    expect(screen.getByRole('alert').textContent).toBe('Pick a day in the last year.');

    pick('2026-12-29');
    await send();
    expect(screen.getByRole('alert').textContent).toBe("That day hasn't come yet.");

    pick('2026-12-20');
    await send();
    expect(screen.getByRole('alert').textContent).toBe('Set 1 needs both numbers.');
    expect(addPastResult).not.toHaveBeenCalled();
  });

  it('offers a year of days on the date input', async () => {
    await show();

    expect([date().min, date().max]).toEqual(['2025-12-29', '2026-12-28']);
  });
});

describe('sending', () => {
  it('sends once on a double tap and goes to the match', async () => {
    vi.mocked(addPastResult).mockResolvedValue({ id: 12 } as MatchDetails);
    await show();
    fill();

    await act(async () => {
      press('Add result');
      press('Add result');
    });

    expect(addPastResult).toHaveBeenCalledExactlyOnceWith(3, {
      format: 'SINGLES',
      playedAt: '2026-12-20T10:00:00.000Z',
      side1: [IVAN],
      side2: [STEFAN],
      sets: [games(6, 4), games(6, 2)],
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/matches/12');
  });

  it.each([
    [400, 'A match cannot be played in the future', 'A match cannot be played in the future.'],
    [404, 'This player has no profile yet', /hasn't finished setting up their account/],
    [403, 'Only a group admin can do this', /no longer an admin/],
  ])('keeps what was entered after a %i "%s"', async (status, detail, shown) => {
    refuse(status, detail);
    await show();
    fill();

    await send();

    expect(screen.getByRole('alert').textContent).toMatch(shown);
    expect(select(1).value).toBe(String(IVAN));
    expect(date().value).toBe('2026-12-20');
    expect(screen.getByRole('button', { name: 'Ivan, set 1, 6 games' })).toBeTruthy();
  });

  it('marks the set the server says is impossible', async () => {
    refuse(400, '6-4 is not a possible set score');
    await show();
    fill();

    await send();

    const cell = screen.getByRole('button', { name: 'Ivan, set 1, 6 games' });
    expect(cell.getAttribute('data-refused')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('6-4 is not a possible set score.');
  });

  it('drops a player who has left the group meanwhile', async () => {
    refuse(400, 'Every player must be a member of the group');
    await show();
    fill();
    vi.mocked(listMembers).mockResolvedValue([MEMBERS[0]!, MEMBERS[2]!]);

    await send();

    expect(screen.getByRole('alert').textContent).toBe('One of the players has left the group.');
    expect(select(1).value).toBe(String(IVAN));
    expect(select(2).value).toBe('');
  });

  it('shows a group that was deleted meanwhile as not available', async () => {
    refuse(404, 'This group does not exist');
    await show();
    fill();

    await send();

    expect(screen.getByText("This group isn't available")).toBeTruthy();
  });
});
