import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  changeRole,
  deleteGroup,
  getGroup,
  getGroupDisputes,
  getRankings,
  listGames,
  listMembers,
  removeMember,
  replaceInviteCode,
  type GroupDetails,
  type MatchDetails,
  type Member,
  type RankingEntry,
} from '@/lib/api';
import { GroupScreen } from './GroupScreen';

// The address is what keeps the tab, so the stand-in for it has to tell the screen when it changes.
const address = vi.hoisted(() => ({
  query: '',
  listeners: new Set<() => void>(),
  replace: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: address.replace }),
  usePathname: () => '/groups/8',
  useSearchParams: () => {
    const subscribe = (listener: () => void) => {
      address.listeners.add(listener);
      return () => address.listeners.delete(listener);
    };
    return new URLSearchParams(useSyncExternalStore(subscribe, () => address.query));
  },
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  changeRole: vi.fn(),
  deleteGroup: vi.fn(),
  getGroup: vi.fn(),
  getGroupDisputes: vi.fn(),
  getRankings: vi.fn(),
  listGames: vi.fn(),
  listMembers: vi.fn(),
  removeMember: vi.fn(),
  replaceInviteCode: vi.fn(),
}));

const ME = 1;
const ACCOUNT = { id: ME, email: 'ana@example.com', displayName: 'Ana' };

const group = (more: Partial<GroupDetails> = {}): GroupDetails => ({
  id: 8,
  name: 'Office Friday',
  description: 'Fridays at six.',
  inviteCode: 'LT7k2',
  memberCount: 3,
  myRole: 'ADMIN',
  ...more,
});
const member = (userId: number, displayName: string, role: Member['role'] = 'MEMBER') => ({
  userId,
  displayName,
  role,
  joinedAt: '2026-11-01T10:00:00Z',
});
const ANA = member(ME, 'Ana', 'ADMIN');
const BOBI = member(2, 'Bobi');
const VERA = member(3, 'Vera');
const entry = (userId: number, position: number): RankingEntry => ({
  position,
  userId,
  displayName: `Player ${userId}`,
  rating: 1700.4 - position,
});
const ranking = (entries: RankingEntry[], me: RankingEntry | null = null, page = 0) => ({
  entries,
  me,
  page,
  size: 20,
});
const refused = (status: number, detail: string) => new ApiError(status, { detail });

/** What the server holds; a change made through a stub shows in the next reading. */
let server: { group: GroupDetails; members: Member[] };

function serve(members: Member[] = [ANA, BOBI, VERA], more: Partial<GroupDetails> = {}) {
  server = { group: group({ memberCount: members.length, ...more }), members };
}

beforeAll(() => {
  // jsdom has neither modal dialogs nor anything that watches what is on screen.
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
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  address.query = '';
  address.replace.mockImplementation((href: string) => {
    address.query = href.split('?')[1] ?? '';
    address.listeners.forEach((listener) => listener());
  });
  serve();
  vi.mocked(getGroupDisputes).mockResolvedValue([]);
  vi.mocked(getGroup).mockImplementation(async () => server.group);
  vi.mocked(listMembers).mockImplementation(async () => server.members);
  vi.mocked(getRankings).mockResolvedValue(ranking([]));
  vi.mocked(listGames).mockResolvedValue({ items: [], page: 0, size: 20, hasNext: false });
});

afterEach(() => vi.unstubAllGlobals());

function renderScreen(query = '') {
  address.query = query;
  render(
    <PlayerProvider player={{ account: ACCOUNT, profile: null }}>
      <GroupScreen id="8" />
    </PlayerProvider>,
  );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => userEvent.click(button(name));
const dialog = () => screen.getByRole('dialog');
const pressInDialog = (name: string) =>
  userEvent.click(within(dialog()).getByRole('button', { name }));
const row = (name: string) => screen.findByRole('button', { name: new RegExp(name) });

async function openPlayers() {
  renderScreen('tab=players');
  await screen.findByText('Bobi');
}

async function openMember(name: string) {
  await userEvent.click(await row(name));
}

describe('the header', () => {
  it('shows the group, its description, its admins and the way to post in it', async () => {
    renderScreen();

    expect(await screen.findByText('3 players · admin Ana')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Office Friday');
    expect(screen.getByText('Fridays at six.')).toBeInTheDocument();
    const post = screen.getByRole('link', { name: 'Post a game in this group' });
    expect(post).toHaveAttribute('href', '/games/new?group=8');
  });

  it('names two admins and counts the rest', async () => {
    serve([ANA, { ...BOBI, role: 'ADMIN' }, { ...VERA, role: 'ADMIN' }, member(4, 'Dani')]);

    renderScreen();

    expect(await screen.findByText('4 players · admins Ana, Bobi +1')).toBeInTheDocument();
  });

  it('keeps to the count when the members cannot be read', async () => {
    vi.mocked(listMembers).mockRejectedValue(refused(500, 'Broken'));

    renderScreen();

    expect(await screen.findByText('3 players')).toBeInTheDocument();
  });

  it('shares the invite link', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    renderScreen();
    vi.stubGlobal('navigator', { share });

    fireEvent.click(await screen.findByRole('button', { name: 'Share' }));

    const url = `${window.location.origin}/j/LT7k2`;
    expect(share).toHaveBeenCalledWith({ text: 'Join Office Friday on Deuce', url });
  });
});

describe('the tabs', () => {
  it('start on the leaderboard, also for a value that means nothing', async () => {
    renderScreen('tab=scores');

    expect(await screen.findByRole('tab', { name: 'Leaderboard' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findByText('Nobody is ranked yet')).toBeInTheDocument();
  });

  it('are kept in the address without adding to the history', async () => {
    renderScreen();

    await userEvent.click(await screen.findByRole('tab', { name: 'Games' }));

    expect(address.replace).toHaveBeenLastCalledWith('/groups/8?tab=games', { scroll: false });
    expect(await screen.findByText('No open games')).toBeInTheDocument();
    expect(listGames).toHaveBeenCalledWith({ groupId: 8, page: 0 });
  });
});

describe('the leaderboard', () => {
  const rows = () => within(screen.getAllByRole('list')[0]!).getAllByRole('listitem');

  it('says what makes people appear when nobody is rated', async () => {
    renderScreen();

    const text = 'Players appear here after 3 rated singles matches.';
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("marks the player's own line and rounds the ratings", async () => {
    vi.mocked(getRankings).mockResolvedValue(ranking([entry(2, 1), entry(ME, 2)], entry(ME, 2)));

    renderScreen();

    expect(await screen.findByText('You')).toBeInTheDocument();
    expect(rows().map((one) => one.textContent)).toEqual(['1P2Player 21699', '2P1You1698']);
    expect(getRankings).toHaveBeenCalledWith({ scope: 'group', key: 8, page: 0, size: 20 });
  });

  it('says so when only the player is not ranked yet', async () => {
    vi.mocked(getRankings).mockResolvedValue(ranking([entry(2, 1)]));

    renderScreen();

    const text = "You'll appear here after 3 rated singles matches.";
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('shows the own line apart while its page is not loaded, and once when it is', async () => {
    const first = Array.from({ length: 20 }, (_, index) => entry(100 + index, index + 1));
    const me = entry(ME, 21);
    vi.mocked(getRankings).mockImplementation(async ({ page }) =>
      page === 0 ? ranking(first, me) : ranking([me], me, 1),
    );
    renderScreen();
    expect(await screen.findByText('You')).toBeInTheDocument();

    await press('Show more');

    expect(screen.getAllByText('You')).toHaveLength(1);
    expect(rows()).toHaveLength(21);
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('takes the button away when the next page turns out empty', async () => {
    const full = Array.from({ length: 20 }, (_, index) => entry(100 + index, index + 1));
    vi.mocked(getRankings).mockImplementation(async ({ page }) =>
      page === 0 ? ranking(full) : ranking([], null, 1),
    );
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Show more' }));

    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
    expect(rows()).toHaveLength(20);
  });

  it('says the group is not available when it has gone', async () => {
    vi.mocked(getRankings).mockRejectedValue(refused(404, 'This group does not exist'));
    vi.mocked(listMembers).mockRejectedValue(refused(404, 'This group does not exist'));

    renderScreen();

    expect(await screen.findByText("This group isn't available")).toBeInTheDocument();
  });
});

describe('the players, for a plain member', () => {
  it('lists them with no controls on the rows and none for the group but leaving', async () => {
    serve([{ ...BOBI, role: 'ADMIN' }, member(ME, 'Ana')], { myRole: 'MEMBER' });

    await openPlayers();

    const list = screen.getByRole('tabpanel');
    expect(within(list).getByText('You')).toBeInTheDocument();
    expect(within(list).getByText('Admin')).toBeInTheDocument();
    const controls = within(list).getAllByRole('button');
    expect(controls.map((one) => one.textContent)).toEqual(['Leave group']);
    expect(within(list).queryByRole('link', { name: 'Add a past result' })).not.toBeInTheDocument();
  });
});

describe('the players, for an admin', () => {
  const addResult = () => screen.queryByRole('link', { name: 'Add a past result' });

  it('offers a past result once there is a second player', async () => {
    await openPlayers();

    expect(addResult()).toHaveAttribute('href', '/groups/8/past-result');
  });

  it('offers no past result to an admin who is alone', async () => {
    serve([ANA]);

    renderScreen('tab=players');
    await screen.findByText('You');

    expect(addResult()).not.toBeInTheDocument();
  });

  it('makes a member an admin and shows it in the list and the header', async () => {
    vi.mocked(changeRole).mockImplementation(async () => {
      server.members = [ANA, { ...BOBI, role: 'ADMIN' }, VERA];
      return server.members[1]!;
    });
    await openPlayers();
    await openMember('Bobi');

    await pressInDialog('Make admin');

    expect(changeRole).toHaveBeenCalledExactlyOnceWith(8, 2, 'ADMIN');
    expect(screen.getByText('3 players · admins Ana, Bobi')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('loses the controls at once after giving up the role', async () => {
    serve([ANA, { ...BOBI, role: 'ADMIN' }]);
    vi.mocked(changeRole).mockImplementation(async () => {
      server = {
        group: { ...server.group, myRole: 'MEMBER' },
        members: [{ ...BOBI, role: 'ADMIN' }, member(ME, 'Ana')],
      };
      return server.members[1]!;
    });
    await openPlayers();
    await openMember('You');

    expect(within(dialog()).queryByRole('button', { name: /Remove from/ })).toBeNull();
    await pressInDialog('Remove admin role');

    expect(screen.queryByRole('button', { name: /Delete group|Bobi/ })).not.toBeInTheDocument();
    expect(screen.getByText('2 players · admin Bobi')).toBeInTheDocument();
    expect(screen.getByRole('tabpanel').firstElementChild).toHaveFocus();
  });

  it('asks before removing, then updates the count and keeps the focus in the list', async () => {
    vi.mocked(removeMember).mockImplementation(async () => {
      serve([ANA, VERA]);
    });
    await openPlayers();
    await openMember('Bobi');
    await pressInDialog('Remove from the group');
    expect(removeMember).not.toHaveBeenCalled();
    expect(within(dialog()).getByText(/can come back only with an invite link/)).toHaveFocus();

    await pressInDialog('Remove from the group');

    expect(removeMember).toHaveBeenCalledExactlyOnceWith(8, 2);
    expect(screen.queryByRole('button', { name: /Bobi/ })).not.toBeInTheDocument();
    expect(screen.getByText('2 players · admin Ana')).toBeInTheDocument();
    expect(screen.getByRole('tabpanel').firstElementChild).toHaveFocus();
  });

  it('counts removing somebody who already left as done', async () => {
    vi.mocked(removeMember).mockImplementation(async () => {
      serve([ANA, VERA]);
      throw refused(404, 'This user is not a member of the group');
    });
    await openPlayers();
    await openMember('Bobi');
    await pressInDialog('Remove from the group');

    await pressInDialog('Remove from the group');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Bobi/ })).not.toBeInTheDocument();
  });

  it('says why the last admin cannot give up the role', async () => {
    vi.mocked(changeRole).mockRejectedValue(refused(409, 'A group must keep at least one admin'));
    await openPlayers();
    await openMember('You');

    await pressInDialog('Remove admin role');

    const text = 'A group needs an admin. Make someone else an admin first.';
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(text);
  });

  it('shows the refusal and takes the controls away when no longer an admin', async () => {
    vi.mocked(changeRole).mockImplementation(async () => {
      serve([member(ME, 'Ana'), { ...BOBI, role: 'ADMIN' }], { myRole: 'MEMBER' });
      throw refused(403, 'Only a group admin can do this');
    });
    await openPlayers();
    await openMember('Bobi');

    await pressInDialog('Make admin');

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'Only a group admin can do this.',
    );
    expect(within(dialog()).queryByRole('button', { name: 'Make admin' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete group' })).not.toBeInTheDocument();
  });

  it('turns into the not-available screen when the group is gone', async () => {
    vi.mocked(changeRole).mockImplementation(async () => {
      vi.mocked(getGroup).mockRejectedValue(refused(404, 'This group does not exist'));
      throw refused(404, 'This group does not exist');
    });
    await openPlayers();
    await openMember('Bobi');

    await pressInDialog('Make admin');

    expect(await screen.findByText("This group isn't available")).toBeInTheDocument();
  });

  it('sends once when pressed twice', async () => {
    vi.mocked(changeRole).mockReturnValue(new Promise(() => {}));
    await openPlayers();
    await openMember('Bobi');

    await userEvent.dblClick(within(dialog()).getByRole('button', { name: 'Make admin' }));

    expect(changeRole).toHaveBeenCalledTimes(1);
  });
});

describe('the group itself', () => {
  it('is left only after asking, for the list in its place', async () => {
    vi.mocked(removeMember).mockResolvedValue();
    await openPlayers();
    await press('Leave group');
    expect(within(dialog()).getByText(/Games you already joined stay yours/)).toBeInTheDocument();

    await pressInDialog('Leave group');

    expect(removeMember).toHaveBeenCalledExactlyOnceWith(8, ME);
    expect(address.replace).toHaveBeenCalledWith('/groups');
  });

  it.each([
    [3, 'You are the only admin. Make someone else an admin first.'],
    [1, 'You are the only player, so delete the group instead.'],
  ])('refuses the last admin of %i players in words that help', async (count, text) => {
    serve([ANA, BOBI, VERA].slice(0, count));
    vi.mocked(removeMember).mockRejectedValue(refused(409, 'A group must keep at least one admin'));
    renderScreen('tab=players');
    await userEvent.click(await screen.findByRole('button', { name: 'Leave group' }));

    await pressInDialog('Leave group');

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(text);
    expect(address.replace).not.toHaveBeenCalled();
  });

  it('gets a new link, which the card then shows', async () => {
    vi.mocked(replaceInviteCode).mockImplementation(async () => {
      server.group = { ...server.group, inviteCode: 'NEW99' };
      return server.group;
    });
    await openPlayers();
    await press('New invite link');

    await pressInDialog('Make new link');

    expect(screen.getByText(/\/j\/NEW99$/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/The new link is ready/)).toBeInTheDocument();
  });

  it('is deleted only after asking, once, for the list', async () => {
    vi.mocked(deleteGroup).mockResolvedValue();
    await openPlayers();
    await press('Delete group');
    expect(within(dialog()).getByText(/can't be undone/)).toBeInTheDocument();

    await userEvent.dblClick(within(dialog()).getByRole('button', { name: 'Delete group' }));

    expect(deleteGroup).toHaveBeenCalledExactlyOnceWith(8);
    expect(address.replace).toHaveBeenCalledExactlyOnceWith('/groups');
  });

  it('shows the not-available screen when it was deleted by somebody else', async () => {
    vi.mocked(deleteGroup).mockImplementation(async () => {
      vi.mocked(getGroup).mockRejectedValue(refused(404, 'This group does not exist'));
      throw refused(404, 'This group does not exist');
    });
    await openPlayers();
    await press('Delete group');

    await pressInDialog('Delete group');

    expect(await screen.findByText("This group isn't available")).toBeInTheDocument();
  });
});

describe('scores to settle', () => {
  const disputed = {
    id: 31,
    playedAt: '2026-11-17T16:00:00Z',
    side1: [{ userId: 2, displayName: 'Bobi' }],
    side2: [{ userId: 3, displayName: 'Vera' }],
    sets: [],
  } as unknown as MatchDetails;

  it('are listed for an admin, each leading to its match', async () => {
    vi.mocked(getGroupDisputes).mockResolvedValue([disputed]);

    renderScreen();

    const row = await screen.findByRole('link', { name: /Bobi vs Vera/ });
    expect(row).toHaveAttribute('href', '/matches/31');
    expect(screen.getByRole('heading', { name: 'Scores to settle' })).toBeInTheDocument();
  });

  it('are not asked for by a plain member', async () => {
    serve(undefined, { myRole: 'MEMBER' });

    renderScreen();
    await screen.findByText('3 players · admin Ana');

    expect(getGroupDisputes).not.toHaveBeenCalled();
  });

  it.each([403, 404])('show nothing when the server answers %i', async (status) => {
    vi.mocked(getGroupDisputes).mockRejectedValue(new ApiError(status, {}));

    renderScreen();
    await screen.findByText('3 players · admin Ana');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('Scores to settle')).not.toBeInTheDocument();
  });

  it('can be asked for again after a failure, and go when settled', async () => {
    vi.mocked(getGroupDisputes).mockRejectedValueOnce(new ApiError(0, {}));
    vi.mocked(getGroupDisputes).mockResolvedValue([disputed]);
    renderScreen();
    await screen.findByText("Couldn't check for scores to settle.");

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByRole('link', { name: /Bobi vs Vera/ });
    vi.mocked(getGroupDisputes).mockResolvedValue([]);
    fireEvent.focus(window);

    await vi.waitFor(() => expect(screen.queryByText('Scores to settle')).not.toBeInTheDocument());
  });
});
