import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import {
  ApiError,
  getRankings,
  listDistricts,
  listMyGroups,
  type GroupSummary,
  type RankingEntry,
  type RankingQuery,
} from '@/lib/api';
import { RankingsScreen } from './RankingsScreen';

// The address is what keeps the filters, so the stand-in for it has to tell the screen of changes.
const address = vi.hoisted(() => ({ query: '', listeners: new Set<() => void>() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: (href: string) => {
      address.query = href.split('?')[1] ?? '';
      address.listeners.forEach((listener) => listener());
    },
  }),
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
  getRankings: vi.fn(),
  listDistricts: vi.fn(),
  listMyGroups: vi.fn(),
}));

const ME = 1;
const ACCOUNT = { id: ME, email: 'ana@example.com', displayName: 'Ana' };
const PROFILE = {
  ntrp: 3.5,
  birthYear: 1990,
  districtId: 3,
  districtName: 'Lozenets',
  reliability: 100,
};
const DISTRICTS = [
  { id: 3, name: 'Lozenets' },
  { id: 4, name: 'Mladost' },
];
const UNRANKED = "You'll appear here after 3 rated singles matches.";

const entry = (userId: number, position: number): RankingEntry => ({
  position,
  userId,
  displayName: `Player ${userId}`,
  rating: 1700 - position,
});
const answer = (entries: RankingEntry[], me: RankingEntry | null = null, page = 0) => ({
  entries,
  me,
  page,
  size: 20,
});
const group = (id: number, name: string): GroupSummary => ({
  id,
  name,
  memberCount: 2,
  role: 'MEMBER',
});

beforeAll(() => {
  // jsdom has neither modal dialogs nor anything that watches what is on screen.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

beforeEach(() => {
  vi.resetAllMocks();
  address.query = '';
  vi.mocked(getRankings).mockResolvedValue(answer([entry(2, 1)]));
  vi.mocked(listDistricts).mockResolvedValue(DISTRICTS);
  vi.mocked(listMyGroups).mockResolvedValue([group(8, 'Office'), group(9, 'Club')]);
});

function renderScreen() {
  render(
    <PlayerProvider player={{ account: ACCOUNT, profile: PROFILE }}>
      <RankingsScreen />
    </PlayerProvider>,
  );
}

const asked = (scope: RankingQuery['scope'], key?: number) =>
  expect(getRankings).toHaveBeenLastCalledWith({ scope, key, page: 0, size: 20 });
const tab = (name: string) => userEvent.click(screen.getByRole('tab', { name }));
const chip = (name: RegExp) => screen.getByRole('button', { name });

async function choose(filter: RegExp, choice: string) {
  await userEvent.click(chip(filter));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('radio', { name: choice }));
}

describe('RankingsScreen', () => {
  it('shows the whole city first', async () => {
    renderScreen();

    expect(await screen.findByText('Player 2')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'City' })).toHaveAttribute('aria-selected', 'true');
    expect(chip(/All ages/)).toBeVisible();
    expect(screen.getByText(UNRANKED)).toBeVisible();
    asked('city');
  });

  it('leads from a name to that player’s page, and not from the player’s own', async () => {
    vi.mocked(getRankings).mockResolvedValue(answer([entry(2, 1), entry(ME, 2)]));
    renderScreen();

    const link = await screen.findByRole('link', { name: 'Player 2' });

    expect(link).toHaveAttribute('href', '/players/2');
    const rows = within(screen.getByRole('tabpanel'));
    expect(rows.getAllByRole('link')).toEqual([link]);
  });

  it('keeps the pinned own row without a link', async () => {
    vi.mocked(getRankings).mockResolvedValue(answer([entry(2, 1)], entry(ME, 21)));
    renderScreen();
    await screen.findByText('You');

    expect(screen.queryByRole('link', { name: 'You' })).not.toBeInTheDocument();
  });

  it('puts the chosen age in the address and asks for that leaderboard', async () => {
    renderScreen();
    await screen.findByText('Player 2');

    await choose(/All ages/, '45+');

    expect(address.query).toBe('age=45');
    asked('age', 45);
    await screen.findByText('Player 2');
    expect(screen.queryByText(UNRANKED)).not.toBeInTheDocument();
  });

  it('keeps the age while another tab is shown', async () => {
    address.query = 'age=35';
    renderScreen();

    await tab('District');
    expect(address.query).toBe('scope=district&age=35');
    await tab('City');

    expect(address.query).toBe('age=35');
    expect(chip(/35\+/)).toBeVisible();
    asked('age', 35);
  });

  it("starts on the player's own district and says why they are not on it", async () => {
    address.query = 'scope=district';
    renderScreen();

    expect(chip(/Lozenets/)).toBeVisible();
    expect(await screen.findByText(UNRANKED)).toBeVisible();
    asked('district', 3);
  });

  it('says nothing about the player on a district that is not theirs', async () => {
    address.query = 'scope=district';
    renderScreen();
    await screen.findByText('Player 2');

    await choose(/Lozenets/, 'Mladost');

    expect(await screen.findByText('Player 2')).toBeVisible();
    expect(chip(/Mladost/)).toBeVisible();
    expect(screen.queryByText(UNRANKED)).not.toBeInTheDocument();
    asked('district', 4);
  });

  it('can read the districts again after a failure', async () => {
    address.query = 'scope=district';
    vi.mocked(listDistricts).mockRejectedValueOnce(new ApiError(0, {}));
    renderScreen();
    await userEvent.click(chip(/Lozenets/));
    const sheet = within(screen.getByRole('dialog'));

    await userEvent.click(await sheet.findByRole('button', { name: 'Try again' }));

    expect(await sheet.findByRole('radio', { name: 'Mladost' })).toBeVisible();
  });

  it('drops a district that does not exist', async () => {
    address.query = 'scope=district&district=99';
    vi.mocked(getRankings).mockImplementation(async ({ key }) => {
      if (key === 99) throw new ApiError(404, {});
      return answer([entry(2, 1)]);
    });
    renderScreen();

    expect(await screen.findByText('Player 2')).toBeVisible();
    expect(address.query).toBe('scope=district');
    asked('district', 3);
  });

  it('takes the first group by name in place of one that is not the players', async () => {
    address.query = 'scope=group&group=77';
    renderScreen();

    expect(await screen.findByText('Player 2')).toBeVisible();
    expect(chip(/Club/)).toBeVisible();
    asked('group', 9);
  });

  it('reads the groups again when the chosen one is gone', async () => {
    address.query = 'scope=group&group=9';
    vi.mocked(listMyGroups)
      .mockResolvedValueOnce([group(9, 'Club'), group(8, 'Office')])
      .mockResolvedValue([group(8, 'Office')]);
    vi.mocked(getRankings).mockImplementation(async ({ key }) => {
      if (key === 9) throw new ApiError(404, {});
      return answer([entry(2, 1)]);
    });
    renderScreen();

    expect(await screen.findByText('Player 2')).toBeVisible();
    expect(chip(/Office/)).toBeVisible();
    expect(address.query).toBe('scope=group');
  });

  it('leads a player without groups to them', async () => {
    address.query = 'scope=group';
    vi.mocked(listMyGroups).mockResolvedValue([]);
    renderScreen();

    expect(await screen.findByRole('heading', { name: 'No groups yet' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to groups' })).toHaveAttribute('href', '/groups');
    expect(getRankings).not.toHaveBeenCalled();
  });

  it("pins the player's row until the list reaches it", async () => {
    const me = entry(ME, 21);
    vi.mocked(getRankings)
      .mockResolvedValueOnce({ ...answer([entry(2, 1)], me), size: 1 })
      .mockResolvedValueOnce(answer([me], me, 1));
    renderScreen();
    const label = await screen.findByText('Your place');
    expect(within(label.parentElement!).getByText('You')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Show more' }));

    expect(screen.queryByText('Your place')).not.toBeInTheDocument();
    expect(screen.getByText('You')).toBeVisible();
  });
});
