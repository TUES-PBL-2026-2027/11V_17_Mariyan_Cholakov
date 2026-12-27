import { fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, getGroup, type GroupDetails } from '@/lib/api';
import { newGroup } from '@/lib/new-group';
import { InviteScreen } from './InviteScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  getGroup: vi.fn(),
}));

const GROUP: GroupDetails = {
  id: 8,
  name: 'Office Friday',
  description: null,
  inviteCode: 'LT7k2',
  memberCount: 3,
  myRole: 'ADMIN',
};
const LINK = `${window.location.origin}/j/LT7k2`;
const SHOWN = LINK.replace('http://', '');

const share = vi.fn<(data: ShareData) => Promise<void>>();
const writeText = vi.fn<(text: string) => Promise<void>>();

function device({ canShare = true, canCopy = true } = {}) {
  vi.stubGlobal('navigator', {
    share: canShare ? share : undefined,
    clipboard: canCopy ? { writeText } : undefined,
  });
}

// Not userEvent, which puts a clipboard of its own in the navigator.
const press = async (name: string) => {
  fireEvent.click(await screen.findByRole('button', { name }));
};

function renderScreen(id = '8') {
  return render(
    <StrictMode>
      <InviteScreen id={id} />
    </StrictMode>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  newGroup.forget();
  vi.mocked(getGroup).mockResolvedValue(GROUP);
  share.mockResolvedValue();
  writeText.mockResolvedValue();
  device();
});

afterEach(() => vi.unstubAllGlobals());

describe('InviteScreen', () => {
  it('shows the link without its protocol and the way into the group', async () => {
    renderScreen();

    expect(await screen.findByText(SHOWN)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Office Friday');
    expect(screen.getByRole('link', { name: 'Open the group' })).toHaveAttribute(
      'href',
      '/groups/8',
    );
  });

  it('says the group was created only on the first showing after creating it', async () => {
    newGroup.remember(8);
    const first = renderScreen();
    expect(await screen.findByText('Group created. You are the admin.')).toBeInTheDocument();
    first.unmount();

    renderScreen();

    expect(await screen.findByText('3 players')).toBeInTheDocument();
    expect(screen.queryByText(/Group created/)).not.toBeInTheDocument();
  });

  it('copies the whole link and says so', async () => {
    renderScreen();

    await press('Copy');

    const said = await screen.findByText('Link copied');
    expect(said.closest('[role="status"]')).not.toHaveClass('sr-only');
    expect(writeText).toHaveBeenCalledExactlyOnceWith(LINK);
    expect(share).not.toHaveBeenCalled();
  });

  it('shows the link to copy by hand when it cannot be copied', async () => {
    device({ canShare: false, canCopy: false });
    renderScreen();

    await press('Copy');

    expect(await screen.findByText(LINK)).toHaveClass('select-all');
    expect(screen.getByText('Copy this link to share it:')).toBeInTheDocument();
  });

  it('hands the link to the share sheet', async () => {
    renderScreen();

    await press('Share invite');

    expect(share).toHaveBeenCalledExactlyOnceWith({
      text: 'Join Office Friday on Deuce',
      url: LINK,
    });
  });

  it('says a group that is not found is not available', async () => {
    vi.mocked(getGroup).mockRejectedValue(new ApiError(404, {}));

    renderScreen();

    const title = "This group isn't available";
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to groups' })).toHaveAttribute('href', '/groups');
  });

  it('does not ask for an id that cannot be one', () => {
    renderScreen('nine');

    expect(screen.getByRole('link', { name: 'Go to groups' })).toBeInTheDocument();
    expect(getGroup).not.toHaveBeenCalled();
  });
});
