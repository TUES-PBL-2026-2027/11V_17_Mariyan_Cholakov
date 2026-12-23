import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, loginWithGoogle } from '@/lib/api';
import { sessionStore } from '@/lib/session';
import { GoogleSection } from './GoogleSection';

vi.mock('next/script', () => ({
  default: function Script({ onReady }: { onReady: () => void }) {
    useEffect(() => onReady(), [onReady]);
    return null;
  },
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  loginWithGoogle: vi.fn(),
}));

const initialize = vi.fn();
const renderButton = vi.fn();
const PANEL_WIDTH = 288;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'client-id');
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(PANEL_WIDTH);
  window.google = { accounts: { id: { initialize, renderButton } } };
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  delete window.google;
  localStorage.clear();
});

async function chooseAccount() {
  const [options] = initialize.mock.lastCall!;
  await act(async () => options.callback({ credential: 'id-token' }));
}

describe('GoogleSection', () => {
  it('draws the button as wide as the panel', () => {
    render(<GoogleSection />);

    expect(renderButton.mock.lastCall![1]).toMatchObject({ width: PANEL_WIDTH });
    expect(screen.getByText('or')).toBeInTheDocument();
  });

  it('signs in with the ID token', async () => {
    vi.mocked(loginWithGoogle).mockResolvedValue({ token: 'abc' });
    render(<GoogleSection />);

    await chooseAccount();

    expect(loginWithGoogle).toHaveBeenCalledWith('id-token');
    expect(sessionStore.getToken()).toBe('abc');
  });

  it('initializes once however often the button is shown', () => {
    render(<GoogleSection />).unmount();

    render(<GoogleSection />);

    expect(initialize).toHaveBeenCalledOnce();
    expect(renderButton).toHaveBeenCalledTimes(2);
  });

  it('shows a refusal as a sentence', async () => {
    const detail = 'This email is already linked to another Google account';
    vi.mocked(loginWithGoogle).mockRejectedValue(new ApiError(409, { detail }));
    render(<GoogleSection />);

    await chooseAccount();

    expect(screen.getByRole('alert')).toHaveTextContent(detail);
  });

  it('shows nothing without a client id', () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', '');

    const { container } = render(<GoogleSection />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing when the script brought no Google', () => {
    delete window.google;

    const { container } = render(<GoogleSection />);

    expect(container).toBeEmptyDOMElement();
  });
});
