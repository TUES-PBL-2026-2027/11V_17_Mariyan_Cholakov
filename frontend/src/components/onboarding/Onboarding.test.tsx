import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import { RedirectOnboarded } from '@/components/account/RedirectOnboarded';
import { ApiError, listDistricts, saveProfile, type Profile } from '@/lib/api';
import { Onboarding } from './Onboarding';

// A small stand-in for the router: the address is real history, and screens follow it.
const router = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const go = (method: 'pushState' | 'replaceState') => (href: string) => {
    // Leaving onboarding would unmount the screen, so its address must not follow.
    if (!href.startsWith('/onboarding')) return;
    window.history[method](null, '', href);
    listeners.forEach((listener) => listener());
  };
  return {
    push: vi.fn(go('pushState')),
    replace: vi.fn(go('replaceState')),
    back: vi.fn(),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () =>
    new URLSearchParams(useSyncExternalStore(router.subscribe, () => window.location.search)),
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  listDistricts: vi.fn(),
  saveProfile: vi.fn(),
}));

const ACCOUNT = { id: 1, email: 'ana@example.com', displayName: 'Ana' };
const PROFILE = { ntrp: 4, birthYear: 1990, districtId: 2, districtName: 'x', reliability: 100 };
const DISTRICTS = [
  { id: 1, name: 'Средец' },
  { id: 2, name: 'Лозенец' },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('scrollTo', vi.fn());
  vi.mocked(listDistricts).mockResolvedValue(DISTRICTS);
  window.history.replaceState(null, '', '/onboarding?next=%2Fgroups');
});

function renderAt(profile: Profile | null, screenToShow = <Onboarding />) {
  render(
    <PlayerProvider player={{ account: ACCOUNT, profile }}>
      <RedirectOnboarded>{screenToShow}</RedirectOnboarded>
    </PlayerProvider>,
  );
}

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

async function answerAll() {
  await userEvent.click(await screen.findByRole('radio', { name: 'Лозенец' }));
  await press('Continue');
  await userEvent.click(screen.getByRole('radio', { name: /Solid/ }));
  await press('Continue');
  await userEvent.selectOptions(screen.getByLabelText('Year of birth'), '1990');
}

describe('Onboarding', () => {
  it('sends a player who has a profile on to the page they wanted', () => {
    renderAt(PROFILE);

    expect(router.replace).toHaveBeenCalledWith('/groups');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('lists the districts in Bulgarian order', async () => {
    renderAt(null);

    const radios = await screen.findAllByRole('radio');

    expect(radios.map((radio) => radio.closest('label')?.textContent)).toEqual([
      'Лозенец',
      'Средец',
    ]);
  });

  it('can load the districts again after a failure', async () => {
    vi.mocked(listDistricts).mockRejectedValueOnce(new ApiError(0, {}));
    renderAt(null);
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");

    await press('Try again');

    expect(await screen.findByRole('radio', { name: 'Лозенец' })).toBeVisible();
  });

  it('falls back to the first unanswered step', () => {
    window.history.replaceState(null, '', '/onboarding?next=%2Fgroups&step=year');

    renderAt(null);

    expect(screen.getByRole('heading', { name: 'Where do you play?' })).toBeVisible();
    expect(router.replace).toHaveBeenCalledWith('/onboarding?next=%2Fgroups&step=district');
  });

  it('does not move on without an answer', async () => {
    renderAt(null);

    await press('Continue');

    expect(screen.getByRole('alert')).toHaveTextContent('Choose your district.');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('does not save without a year of birth', async () => {
    renderAt(null);
    await userEvent.click(await screen.findByRole('radio', { name: 'Лозенец' }));
    await press('Continue');
    await userEvent.click(screen.getByRole('radio', { name: /Solid/ }));
    await press('Continue');

    await press('Finish');

    expect(screen.getByLabelText('Year of birth')).toHaveAccessibleDescription(
      'Choose your year of birth.',
    );
    expect(saveProfile).not.toHaveBeenCalled();
  });

  it('saves the answers once, however often Finish is pressed', async () => {
    vi.mocked(saveProfile).mockReturnValue(new Promise(() => {}));
    renderAt(null);
    await answerAll();

    await press('Finish');
    await press('Finish');

    expect(saveProfile).toHaveBeenCalledExactlyOnceWith({
      districtId: 2,
      ntrp: 4,
      birthYear: 1990,
    });
  });

  it('leaves for the wanted page once saved', async () => {
    vi.mocked(saveProfile).mockResolvedValue(PROFILE);
    renderAt(null);
    await answerAll();

    await press('Finish');

    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/groups');
  });

  it('keeps the answers when saving fails', async () => {
    vi.mocked(saveProfile).mockRejectedValue(new ApiError(409, {}));
    renderAt(null);
    await answerAll();

    await press('Finish');

    expect(screen.getByRole('alert')).toHaveTextContent('Press Finish again.');
    expect(screen.getByLabelText('Year of birth')).toHaveValue('1990');
  });
});
