import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTournament, getGroup, type GroupDetails, type TournamentDetails } from '@/lib/api';
import { NewTournamentScreen } from './NewTournamentScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getGroup: vi.fn(),
  createTournament: vi.fn(),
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

describe('the start date of a new tournament', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(createTournament).mockReset();
  });

  async function createOn(day: string) {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-29T10:00:00Z'));
    vi.mocked(createTournament).mockResolvedValue({ id: 5 } as TournamentDetails);
    show('ADMIN');
    const date = await screen.findByLabelText('Start date');
    fireEvent.change(date, { target: { value: day } });
    await userEvent.click(screen.getByRole('button', { name: 'Create tournament' }));
    return date;
  }

  it.each(['2026-12-28', '2027-12-30'])('refuses %s', async (day) => {
    const date = await createOn(day);

    expect(date).toHaveAccessibleDescription('Pick a day from today to a year ahead.');
    expect(date).toHaveAttribute('min', '2026-12-29');
    expect(date).toHaveAttribute('max', '2027-12-29');
    expect(createTournament).not.toHaveBeenCalled();
  });

  it.each(['2026-12-29', '2027-12-29'])('sends %s', async (day) => {
    await createOn(day);

    expect(createTournament).toHaveBeenCalledOnce();
  });
});
