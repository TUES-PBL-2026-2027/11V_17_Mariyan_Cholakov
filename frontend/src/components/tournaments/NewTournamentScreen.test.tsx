import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getGroup, type GroupDetails } from '@/lib/api';
import { NewTournamentScreen } from './NewTournamentScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getGroup: vi.fn(),
}));

function show(myRole: GroupDetails['myRole']) {
  vi.mocked(getGroup).mockResolvedValue({
    id: 3,
    name: 'Office Friday',
    description: null,
    inviteCode: 'abc',
    memberCount: 4,
    myRole,
  });
  render(<NewTournamentScreen id="3" />);
}

describe('NewTournamentScreen', () => {
  it('gives an admin the form', async () => {
    show('ADMIN');

    expect(await screen.findByRole('button', { name: 'Create tournament' })).toBeInTheDocument();
  });

  it('gives a member who is not an admin no form', async () => {
    show('MEMBER');

    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
