import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getGroup } from '@/lib/api';
import { GroupScreen } from './GroupScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getGroup: vi.fn(),
}));

afterEach(() => vi.unstubAllGlobals());

describe('GroupScreen', () => {
  it('shows the group, its description and an invite to share', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    vi.mocked(getGroup).mockResolvedValue({
      id: 8,
      name: 'Office Friday',
      description: 'Fridays at six.',
      inviteCode: 'LT7k2',
      memberCount: 1,
      myRole: 'MEMBER',
    });
    render(<GroupScreen id="8" />);
    expect(await screen.findByRole('heading', { name: 'Office Friday' })).toBeInTheDocument();
    expect(screen.getByText('1 player')).toBeInTheDocument();
    expect(screen.getByText('Fridays at six.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Share' }));

    const url = `${window.location.origin}/j/LT7k2`;
    expect(share).toHaveBeenCalledWith({ text: 'Join Office Friday on Deuce', url });
  });
});
