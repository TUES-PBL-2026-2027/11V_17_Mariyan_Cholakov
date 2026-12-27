import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerProvider } from '@/components/account/AccountContext';
import { ApiError, listDistricts, renameMe, saveProfile } from '@/lib/api';
import { SettingsScreen } from './SettingsScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  listDistricts: vi.fn(),
  renameMe: vi.fn(),
  saveProfile: vi.fn(),
}));

const ACCOUNT = { id: 1, email: 'ana@example.com', displayName: 'Ana' };
const PROFILE = {
  ntrp: 4,
  birthYear: 1990,
  districtId: 2,
  districtName: 'Лозенец',
  reliability: 100,
};
const DISTRICTS = [
  { id: 1, name: 'Средец' },
  { id: 2, name: 'Лозенец' },
];

// jsdom has no modal dialogs.
beforeAll(() => {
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
  vi.mocked(listDistricts).mockResolvedValue(DISTRICTS);
  vi.mocked(renameMe).mockImplementation(async (request) => ({ ...ACCOUNT, ...request }));
  vi.mocked(saveProfile).mockImplementation(async (request) => ({ ...PROFILE, ...request }));
});

function renderSettings() {
  render(
    <PlayerProvider player={{ account: ACCOUNT, profile: PROFILE }}>
      <SettingsScreen />
    </PlayerProvider>,
  );
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));
const nameField = () => screen.getByLabelText('Name');
const yearField = () => screen.getByLabelText('Year of birth');

async function rename(name: string) {
  await userEvent.clear(nameField());
  await userEvent.type(nameField(), name);
}

describe('SettingsScreen', () => {
  it('shows the saved profile', async () => {
    renderSettings();

    expect(nameField()).toHaveValue('Ana');
    expect(yearField()).toHaveValue('1990');
    expect(screen.getByRole('button', { name: 'Level NTRP 4.0 · Solid' })).toBeVisible();
    expect(await screen.findByRole('option', { name: 'Средец' })).toBeInTheDocument();
    expect(screen.getByLabelText('District')).toHaveDisplayValue('Лозенец');
  });

  it('keeps the district shown when the list fails, and can load it again', async () => {
    vi.mocked(listDistricts).mockRejectedValueOnce(new ApiError(0, {}));
    renderSettings();
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(screen.getByLabelText('District')).toHaveDisplayValue('Лозенец');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('option', { name: 'Средец' })).toBeInTheDocument();
  });

  it('sends only the name when only the name changed', async () => {
    renderSettings();
    await rename('  Ana K. ');

    await save();

    expect(renameMe).toHaveBeenCalledExactlyOnceWith({ displayName: 'Ana K.' });
    expect(saveProfile).not.toHaveBeenCalled();
    expect(screen.getByText('Saved')).toBeVisible();
  });

  it('saves a level picked in the sheet only on Save', async () => {
    renderSettings();
    await userEvent.click(screen.getByRole('button', { name: /^Level/ }));
    await userEvent.click(screen.getByRole('radio', { name: /Strong/ }));
    expect(saveProfile).not.toHaveBeenCalled();

    await save();

    expect(saveProfile).toHaveBeenCalledExactlyOnceWith({
      ntrp: 4.5,
      birthYear: 1990,
      districtId: 2,
    });
    expect(renameMe).not.toHaveBeenCalled();
  });

  it('sends only what failed when saving again', async () => {
    vi.mocked(saveProfile).mockRejectedValueOnce(new ApiError(409, {}));
    renderSettings();
    await rename('Ana K.');
    await userEvent.selectOptions(yearField(), '1991');

    await save();
    expect(screen.getByRole('alert')).toHaveTextContent('Press Save again.');
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    await save();

    expect(renameMe).toHaveBeenCalledOnce();
    expect(saveProfile).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Saved')).toBeVisible();
  });

  it('asks for a name before sending anything', async () => {
    renderSettings();
    await userEvent.clear(nameField());

    await save();

    expect(nameField()).toHaveAccessibleDescription('Fill this in.');
    // The button is at the bottom, so the field may be out of view.
    expect(nameField()).toHaveFocus();
    expect(renameMe).not.toHaveBeenCalled();
  });

  it('puts a refused name under its field', async () => {
    const errors = [{ field: 'displayName', code: 'Size', message: 'size' }];
    vi.mocked(renameMe).mockRejectedValue(new ApiError(400, { errors }));
    renderSettings();
    await rename('Ana K.');

    await save();

    expect(nameField()).toHaveAccessibleDescription('Use 60 characters or fewer.');
  });

  it('sends once on a double press and drops Saved on the next edit', async () => {
    renderSettings();
    await rename('Ana K.');

    await userEvent.dblClick(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Saved')).toBeVisible();
    await userEvent.type(nameField(), 'a');

    expect(renameMe).toHaveBeenCalledOnce();
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });
});
