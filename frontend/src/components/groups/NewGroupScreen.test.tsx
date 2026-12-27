import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createGroup, type GroupDetails } from '@/lib/api';
import { newGroup } from '@/lib/new-group';
import { NewGroupScreen } from './NewGroupScreen';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  createGroup: vi.fn(),
}));

const name = () => screen.getByLabelText('Name');
const description = () => screen.getByLabelText('Description');
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create group' }));

beforeEach(() => {
  vi.resetAllMocks();
  newGroup.forget();
  vi.mocked(createGroup).mockResolvedValue({ id: 8 } as GroupDetails);
});

describe('NewGroupScreen', () => {
  it('does not send a group without a name, and moves to the field', async () => {
    render(<NewGroupScreen />);
    await userEvent.type(name(), '   ');

    await submit();

    expect(name()).toHaveAccessibleDescription('Give the group a name.');
    expect(name()).toHaveFocus();
    expect(createGroup).not.toHaveBeenCalled();
  });

  it('creates the group and replaces the form with its invite', async () => {
    render(<NewGroupScreen />);
    await userEvent.type(name(), 'Office Friday');
    await userEvent.type(description(), 'Fridays at six.');

    await submit();

    expect(createGroup).toHaveBeenCalledExactlyOnceWith({
      name: 'Office Friday',
      description: 'Fridays at six.',
    });
    expect(replace).toHaveBeenCalledWith('/groups/8/invite');
    expect(newGroup.is(8)).toBe(true);
  });

  it("shows the server's refusal of a field at that field", async () => {
    const problem = { field: 'description', code: 'Size', message: 'size must be 0 to 300' };
    vi.mocked(createGroup).mockRejectedValue(new ApiError(400, { errors: [problem] }));
    render(<NewGroupScreen />);
    await userEvent.type(name(), 'Office Friday');

    await submit();

    expect(description()).toHaveAccessibleDescription(/Use 300 characters or fewer\./);
    expect(description()).toHaveFocus();
    expect(replace).not.toHaveBeenCalled();
  });

  it('says any other refusal as a sentence and can be sent again', async () => {
    const detail = 'Could not create a free invite code; try again';
    vi.mocked(createGroup).mockRejectedValueOnce(new ApiError(503, { detail }));
    render(<NewGroupScreen />);
    await userEvent.type(name(), 'Office Friday');
    await submit();
    expect(screen.getByRole('alert')).toHaveTextContent(`${detail}.`);

    await submit();

    expect(replace).toHaveBeenCalledWith('/groups/8/invite');
  });

  it('sends once when pressed twice', async () => {
    vi.mocked(createGroup).mockReturnValue(new Promise(() => {}));
    render(<NewGroupScreen />);
    await userEvent.type(name(), 'Office Friday');

    await userEvent.dblClick(screen.getByRole('button', { name: 'Create group' }));

    expect(createGroup).toHaveBeenCalledTimes(1);
  });
});
