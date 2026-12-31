import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  createGame,
  listClubs,
  listDistricts,
  listMyGroups,
  type GameDetails,
} from '@/lib/api';
import { PostScreen } from './PostScreen';

const replace = vi.hoisted(() => vi.fn());
const address = vi.hoisted(() => ({ query: '' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(address.query),
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  createGame: vi.fn(),
  listClubs: vi.fn(),
  listDistricts: vi.fn(),
  listMyGroups: vi.fn(),
}));

// Monday, 12:00 in Sofia.
const NOW = new Date('2026-11-23T10:00:00Z');
const ACCOUNT = { id: 1, email: 'ana@example.com', displayName: 'Ana' };
const PROFILE = {
  ntrp: 3.5,
  birthYear: 1990,
  districtId: 2,
  districtName: 'Лозенец',
};
const DISTRICTS = [
  { id: 1, name: 'Изгрев' },
  { id: 2, name: 'Лозенец' },
  { id: 3, name: 'Младост' },
];
const club = (id: number, name: string, districtId: number | null, address = 'ul. Court 1') => ({
  id,
  name,
  districtId,
  address,
  clickplayUrl: null,
  websiteUrl: null,
});
const CLUBS = [
  club(10, 'Zenit', 1),
  club(11, 'Baseline', 3, 'bul. Malinov 5'),
  club(12, 'Ace', 2),
  club(13, 'Wanderers', null),
];
const GROUP = { id: 7, name: 'Friends', role: 'MEMBER' as const, memberCount: 4 };

// jsdom has no modal dialogs.
beforeAll(() => {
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
  address.query = '';
  // Only the date, so that waiting for the screen still works.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  vi.mocked(listClubs).mockResolvedValue(CLUBS);
  vi.mocked(listDistricts).mockResolvedValue(DISTRICTS);
  vi.mocked(listMyGroups).mockResolvedValue([]);
  vi.mocked(createGame).mockResolvedValue({ id: 42 } as GameDetails);
});

afterEach(() => vi.useRealTimers());

function renderScreen() {
  render(
    <PlayerProvider player={{ account: ACCOUNT, profile: PROFILE }}>
      <PostScreen />
    </PlayerProvider>,
  );
}

const starts = () => screen.getByRole('button', { name: /^Start/ });
const duration = () => screen.getByRole('button', { name: /^Duration/ });
const groupButton = () => screen.getByRole('button', { name: /^Group/ });
const openTimes = async () => {
  await userEvent.click(starts());
  return within(screen.getByRole('dialog'));
};
const pickStart = async (time: string) =>
  userEvent.click((await openTimes()).getByRole('radio', { name: time }));
const pickDuration = async (label: string) => {
  await userEvent.click(duration());
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('radio', { name: label }));
};
const pickGroup = async (label: string) => {
  await userEvent.click(await screen.findByRole('button', { name: /^Group/ }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('radio', { name: label }));
};
const post = () => userEvent.click(screen.getByRole('button', { name: 'Post game' }));
const clubButton = () => screen.getByRole('button', { name: /^Club/ });
const field = (label: string) => screen.getByLabelText(label);
const day = (name: string) => screen.getByRole('radio', { name });
const slide = (name: string, value: number) =>
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });

async function pickClub(name = 'Ace') {
  await userEvent.click(clubButton());
  await userEvent.click(await screen.findByText(name));
}

async function openClubs() {
  renderScreen();
  await userEvent.click(clubButton());
  return screen.findByRole('searchbox', { name: 'Search 4 clubs' });
}

const clubNames = () =>
  within(screen.getByRole('dialog'))
    .getAllByRole('radio')
    .map((radio) => radio.closest('label')!.querySelector('b')!.textContent);

async function refuse(error: ApiError) {
  vi.mocked(createGame).mockRejectedValue(error);
  renderScreen();
  await pickClub();
  await post();
}

describe('PostScreen', () => {
  it('starts with a singles game tomorrow at 18:00 for 1 hour, open to any level', () => {
    renderScreen();

    expect(screen.getByRole('radio', { name: 'Singles' })).toBeChecked();
    expect(day('Tue 24 Nov')).toBeChecked();
    expect(starts()).toHaveAccessibleName('Start 18:00');
    expect(duration()).toHaveAccessibleName('Duration 1 hour');
    expect(screen.getByRole('slider', { name: 'Lowest level' })).toHaveValue('2.5');
    expect(screen.getByRole('slider', { name: 'Highest level' })).toHaveValue('5');
    expect(screen.getByText('Any level')).toBeInTheDocument();
  });

  it('sends what was filled in and moves to the game', async () => {
    vi.mocked(listMyGroups).mockResolvedValue([GROUP]);
    renderScreen();
    await userEvent.click(screen.getByRole('radio', { name: 'Doubles' }));
    await userEvent.click(day('Wed 25 Nov'));
    await pickStart('19:30');
    await pickDuration('2 hours');
    await pickClub();
    slide('Lowest level', 3.5);
    slide('Highest level', 4.5);
    await pickGroup('Friends');
    await userEvent.type(field('Note'), '  New balls.  ');

    await post();

    expect(createGame).toHaveBeenCalledExactlyOnceWith({
      clubId: 12,
      groupId: 7,
      format: 'DOUBLES',
      startsAt: '2026-11-25T17:30:00.000Z',
      endsAt: '2026-11-25T19:30:00.000Z',
      levelMin: 3.5,
      levelMax: 4.5,
      note: 'New balls.',
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/games/42');
  });

  it('leaves out an empty note and the group of everyone', async () => {
    renderScreen();
    await pickClub();
    await userEvent.type(field('Note'), '   ');

    await post();

    const [sent] = vi.mocked(createGame).mock.calls[0]!;
    expect(sent.note).toBeUndefined();
    expect(sent.groupId).toBeUndefined();
  });

  it('asks for a club without sending anything, and moves there', async () => {
    renderScreen();

    await post();

    expect(createGame).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a club.');
    expect(clubButton()).toHaveFocus();
    await pickClub();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('sends one game on a double press', async () => {
    renderScreen();
    await pickClub();

    await userEvent.dblClick(screen.getByRole('button', { name: 'Post game' }));

    expect(createGame).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Post game' })).toHaveAttribute('aria-busy', 'true');
  });

  it.each([
    [409, 'You already have a game at that time'],
    [400, 'A game must start in the future'],
  ])('shows a %i "%s" by the time', async (status, detail) => {
    await refuse(new ApiError(status, { detail }));

    expect(starts()).toHaveAccessibleDescription(`${detail}.`);
    expect(starts()).toHaveFocus();
  });

  it('shows a refused note by the note', async () => {
    const errors = [{ field: 'note', code: 'Size', message: 'size must be between 0 and 300' }];

    await refuse(new ApiError(400, { errors }));

    expect(field('Note')).toHaveAccessibleDescription(/Use 300 characters or fewer\./);
    expect(field('Note')).toHaveFocus();
  });

  it('shows anything else above the button, and can send again', async () => {
    await refuse(new ApiError(0, {}));

    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    await post();

    expect(createGame).toHaveBeenCalledTimes(2);
  });

  it('offers only what is still ahead today', async () => {
    renderScreen();

    await userEvent.click(day('Mon 23 Nov'));

    expect(starts()).toHaveAccessibleName('Start 18:00');
    const times = await openTimes();
    expect(times.getAllByRole('radio')[0]).toBe(times.getByRole('radio', { name: '12:30' }));
    expect(times.getByRole('radio', { name: '18:00' })).toBeChecked();
    expect(screen.queryByRole('group', { name: 'Morning' })).not.toBeInTheDocument();
  });

  it('takes the first time of a day without the chosen one, and keeps the length', async () => {
    renderScreen();
    await pickStart('07:00');
    await pickDuration('3 hours');

    await userEvent.click(day('Mon 23 Nov'));

    expect(starts()).toHaveAccessibleName('Start 12:30');
    expect(duration()).toHaveAccessibleName('Duration 3 hours');
  });

  it('closes the times once one is picked', async () => {
    renderScreen();

    await pickStart('09:30');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(starts()).toHaveAccessibleName('Start 09:30');
  });

  it('shows a month from Monday, with the days out of reach disabled', () => {
    renderScreen();

    expect(screen.getByText('November 2026')).toBeInTheDocument();
    expect(day('Sun 22 Nov')).toBeDisabled();
    expect(day('Mon 23 Nov')).toBeEnabled();
    // 1 Nov 2026 is a Sunday, the last column.
    expect(day('Sun 1 Nov').closest('label')).toHaveStyle({ gridColumnStart: '7' });
  });

  it('turns to the next month and no further than the days on offer', async () => {
    renderScreen();
    const next = screen.getByRole('button', { name: 'Next month' });
    const previous = screen.getByRole('button', { name: 'Previous month' });
    expect(previous).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(next);
    await userEvent.click(next);

    expect(screen.getByText('December 2026')).toBeInTheDocument();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(day('Wed 23 Dec')).toBeEnabled();
    expect(day('Thu 24 Dec')).toBeDisabled();
  });

  it('calls doubles friendly', async () => {
    renderScreen();
    expect(screen.queryByText('Unrated')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: 'Doubles' }));

    expect(screen.getByText('Unrated')).toBeInTheDocument();
  });

  it('does not let the two levels cross', () => {
    renderScreen();

    slide('Highest level', 4);
    slide('Lowest level', 5);
    slide('Highest level', 2.5);

    expect(screen.getByRole('slider', { name: 'Lowest level' })).toHaveValue('4');
    expect(screen.getByRole('slider', { name: 'Highest level' })).toHaveValue('4');
  });

  it('offers no group to a player without one', async () => {
    renderScreen();
    await userEvent.click(clubButton());
    await screen.findByRole('searchbox');

    expect(screen.queryByRole('button', { name: /^Group/ })).not.toBeInTheDocument();
  });

  it('can load the groups again after a failure', async () => {
    vi.mocked(listMyGroups)
      .mockRejectedValueOnce(new ApiError(0, {}))
      .mockResolvedValueOnce([GROUP]);
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: 'Group Everyone' })).toBeVisible();
  });
});

describe('the club sheet', () => {
  it('lists the district of the player first and the clubs without one last', async () => {
    await openClubs();

    const groups = screen.getAllByRole('group', { name: /^(Изгрев|Лозенец|Младост|Other)$/ });

    expect(groups.map((group) => group.querySelector('legend')!.textContent)).toEqual([
      'Лозенец',
      'Изгрев',
      'Младост',
      'Other',
    ]);
  });

  it.each([
    ['the name', '  zEn ', ['Zenit']],
    ['the address', 'malinov', ['Baseline']],
    ['the district', 'младост', ['Baseline']],
  ])('searches %s', async (_, query, found) => {
    const search = await openClubs();

    await userEvent.type(search, query);

    expect(clubNames()).toEqual(found);
  });

  it('says when nothing matches, and forgets the search once closed', async () => {
    const search = await openClubs();
    await userEvent.type(search, 'xyz');
    expect(screen.getByText('No clubs match')).toBeVisible();

    fireEvent(screen.getByRole('dialog'), new Event('close'));
    await userEvent.click(clubButton());

    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(clubNames()).toHaveLength(4);
  });

  it('neither sends the form nor closes on Enter in the search', async () => {
    const search = await openClubs();

    await userEvent.type(search, 'ace{Enter}');

    expect(createGame).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it.each(['{Enter}', ' '])('picks the focused club with "%s"', async (key) => {
    await openClubs();
    screen.getByRole('radio', { name: /Zenit/ }).focus();

    await userEvent.keyboard(key);

    expect(clubButton()).toHaveTextContent('Zenit');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('can load the clubs again after a failure', async () => {
    vi.mocked(listClubs).mockRejectedValueOnce(new ApiError(0, {})).mockResolvedValueOnce(CLUBS);
    renderScreen();
    await userEvent.click(clubButton());

    (await screen.findByRole('button', { name: 'Try again' })).focus();
    await userEvent.keyboard('{Enter}');

    expect(await screen.findByRole('searchbox', { name: 'Search 4 clubs' })).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
  });
});

describe('a post form opened from a group', () => {
  const sentGroup = () => vi.mocked(createGame).mock.calls[0]![0].groupId;

  async function open(query = 'group=7') {
    address.query = query;
    renderScreen();
    await pickClub();
  }

  beforeEach(() => {
    vi.mocked(listMyGroups).mockResolvedValue([GROUP]);
  });

  it('has the group chosen, sends it, and goes back to the group', async () => {
    await open();

    expect(await screen.findByRole('button', { name: 'Group Friends' })).toBeVisible();
    expect(groupButton()).toHaveAccessibleName('Group Friends');
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/groups/7');
    await post();

    expect(sentGroup()).toBe(7);
  });

  it('can still be posted to everyone', async () => {
    await open();

    await pickGroup('Everyone');
    await post();

    expect(sentGroup()).toBeUndefined();
  });

  it('sends nothing while the groups are still loading', async () => {
    vi.mocked(listMyGroups).mockReturnValue(new Promise(() => {}));
    await open();

    await post();

    expect(createGame).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent("Groups didn't load. Try again.");
  });

  it('sends nothing when the groups failed, until they load or everyone is chosen', async () => {
    vi.mocked(listMyGroups).mockRejectedValue(new ApiError(0, {}));
    await open();
    await post();
    expect(createGame).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Post to everyone' }));
    await post();

    expect(sentGroup()).toBeUndefined();
    expect(createGame).toHaveBeenCalledOnce();
  });

  it.each([
    ['a group of others', [GROUP]],
    ['a player with no group', []],
  ])('never sends the id of %s, and says so', async (_, groups) => {
    vi.mocked(listMyGroups).mockResolvedValue(groups);
    await open('group=99');

    expect(await screen.findByText(/Not your group/)).toBeInTheDocument();
    await post();

    expect(createGame).toHaveBeenCalledOnce();
    expect(sentGroup()).toBeUndefined();
  });

  it('ignores a value that is not an id', async () => {
    await open('group=abc');

    await post();

    expect(sentGroup()).toBeUndefined();
  });
});
