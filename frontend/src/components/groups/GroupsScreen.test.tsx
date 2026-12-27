import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, listMyGroups, NETWORK_ERROR_STATUS, type GroupSummary } from '@/lib/api';
import { GroupsScreen } from './GroupsScreen';

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  listMyGroups: vi.fn(),
}));

const group = (id: number, more: Partial<GroupSummary> = {}): GroupSummary => ({
  id,
  name: `Group ${id}`,
  role: 'MEMBER',
  memberCount: 24,
  ...more,
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe('GroupsScreen', () => {
  it('lists each group with its size, the admin role and the way to it', async () => {
    vi.mocked(listMyGroups).mockResolvedValue([
      group(3, { name: 'Lozenets Tuesday Tennis' }),
      group(4, { role: 'ADMIN', memberCount: 1 }),
    ]);

    render(<GroupsScreen />);

    const [first, second] = await screen.findAllByRole('listitem');
    const link = within(first!).getByRole('link', { name: /Lozenets Tuesday Tennis/ });
    expect(link).toHaveAttribute('href', '/groups/3');
    expect(link).toHaveTextContent('24 players');
    expect(link).not.toHaveTextContent('admin');
    expect(second).toHaveTextContent('1 player · admin');
  });

  it('offers a new group when there is none yet', async () => {
    vi.mocked(listMyGroups).mockResolvedValue([]);

    render(<GroupsScreen />);

    expect(await screen.findByRole('heading', { name: 'No groups yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'New group' })).toHaveAttribute('href', '/groups/new');
  });

  it('says what went wrong and asks again', async () => {
    const offline = new ApiError(NETWORK_ERROR_STATUS, {});
    vi.mocked(listMyGroups)
      .mockRejectedValueOnce(offline)
      .mockResolvedValue([group(1)]);
    render(<GroupsScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /Group 1/ })).toBeInTheDocument();
  });
});
