import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
} from '@/lib/api';
import { NotificationsBell } from './NotificationsBell';
import { describeNotification } from './notification-text';
import { NotificationsScreen } from './NotificationsScreen';
import { UnreadProvider } from './UnreadProvider';

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  listNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

let nextId = 1;
const note = (kind: string, more: Partial<Notification> = {}): Notification => ({
  id: nextId++,
  kind,
  payload: { gameId: 5, matchId: 9, cancelledById: 2, settledById: 2 },
  actorName: 'Ivan D.',
  readAt: null,
  createdAt: new Date().toISOString(),
  ...more,
});
const seen = (kind: string, more: Partial<Notification> = {}) =>
  note(kind, { readAt: '2026-12-01T10:00:00Z', ...more });

const page = (items: Notification[], unreadCount: number, number = 0, hasNext = false) => ({
  items,
  page: number,
  size: 20,
  hasNext,
  unreadCount,
});

/** What the server answers, to the badge and the list alike. */
function has(items: Notification[], unread = items.filter((one) => !one.readAt).length) {
  vi.mocked(listNotifications).mockResolvedValue(page(items, unread));
}

// jsdom can't follow a link, and says so unless the click is taken from it.
const stay = (event: Event) => event.preventDefault();

beforeAll(() => {
  window.addEventListener('click', stay);
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterAll(() => window.removeEventListener('click', stay));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(markNotificationRead).mockResolvedValue(note('PLAYER_JOINED'));
  nextId = 1;
  vi.mocked(markAllNotificationsRead).mockResolvedValue();
});

const show = (withScreen = true) =>
  act(async () => {
    render(
      <UnreadProvider>
        <NotificationsBell />
        {withScreen && <NotificationsScreen />}
      </UnreadProvider>,
    );
  });

const comeBack = () => act(async () => void window.dispatchEvent(new Event('focus')));
const bell = () => screen.getByRole('link', { name: /^Notifications/ });
const section = (name: string) => screen.getByRole('region', { name });
const links = (name: string) => within(section(name)).getAllByRole('link');
const markAll = () => screen.queryByRole('button', { name: 'Mark all as read' });
const pressMarkAll = () => userEvent.click(markAll()!);

describe('the wording', () => {
  it.each([
    ['PLAYER_JOINED', 'Ivan D. joined your game.', '/games/5'],
    ['PLAYER_LEFT', 'Ivan D. left your game.', '/games/5'],
    ['GAME_CANCELLED', 'Ivan D. cancelled a game you were in.', '/games/5'],
    ['SCORE_TO_CONFIRM', 'Ivan D. sent a score. Confirm or dispute it.', '/matches/9'],
    ['SCORE_DISPUTED', 'Ivan D. disputed the score. Accept or reject the new one.', '/matches/9'],
    ['DISPUTE_SETTLED', 'Ivan D. accepted the new score, so it counts.', '/matches/9'],
    ['MATCH_VOIDED', "One of your matches was disputed and doesn't count.", '/matches/9'],
  ])('of %s', async (kind, text, href) => {
    has([note(kind)]);
    await show();

    const [link] = links('New');

    expect(link).toHaveTextContent(text);
    expect(link).toHaveTextContent('Just now');
    expect(link).toHaveAttribute('href', href);
  });

  it.each([
    ['PLAYER_JOINED', 'Someone joined your game.'],
    ['PLAYER_LEFT', 'Someone left your game.'],
    ['GAME_CANCELLED', 'A game you were in was cancelled.'],
    ['SCORE_TO_CONFIRM', 'A score is waiting. Confirm or dispute it.'],
    ['SCORE_DISPUTED', 'A score was disputed. Accept or reject the new one.'],
    ['DISPUTE_SETTLED', 'The new score was accepted, so it counts.'],
  ])('of %s without a name', async (kind, text) => {
    has([note(kind, { actorName: null })]);
    await show();

    expect(links('New')[0]).toHaveTextContent(text);
  });

  it('tells a deleted group and a timed-out dispute by the missing id', async () => {
    has([
      note('GAME_CANCELLED', { payload: { gameId: 5 } }),
      note('DISPUTE_SETTLED', { payload: { matchId: 9 } }),
    ]);
    await show();

    const [cancelled, settled] = links('New');

    expect(cancelled).toHaveTextContent('A game was cancelled because its group was deleted.');
    expect(settled).toHaveTextContent('Nobody answered in time, so the new score counts.');
  });

  it('leaves out what it does not know', async () => {
    has([
      note('RANK_UP'),
      note('toString'),
      note('PLAYER_JOINED', { payload: {} }),
      note('PLAYER_LEFT'),
    ]);
    await show();

    expect(links('New')).toHaveLength(1);
  });

  it('shows the empty screen, still clearable, when nothing is known', async () => {
    has([note('RANK_UP')]);
    await show();

    expect(screen.getByRole('heading', { name: 'Nothing yet' })).toBeInTheDocument();
    expect(markAll()).toBeInTheDocument();
  });
});

describe('the list', () => {
  it('puts the unread under New and the read under Earlier', async () => {
    has([note('PLAYER_JOINED'), seen('PLAYER_LEFT')]);
    await show();

    expect(links('New')[0]).toHaveTextContent('joined');
    expect(links('Earlier')[0]).toHaveTextContent('left');
  });

  it('leaves out a section with no rows, and the button when all is read', async () => {
    has([seen('PLAYER_LEFT')]);
    await show();

    expect(screen.queryByRole('heading', { name: 'New' })).not.toBeInTheDocument();
    expect(markAll()).not.toBeInTheDocument();
  });

  it('says when there is nothing', async () => {
    has([]);
    await show();

    expect(screen.getByRole('heading', { name: 'Nothing yet' })).toBeInTheDocument();
  });

  it('can be asked for again after it failed', async () => {
    vi.mocked(listNotifications).mockRejectedValue(new ApiError(0, {}));
    await show();
    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    has([note('PLAYER_JOINED')]);

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(links('New')).toHaveLength(1);
  });

  it('is read again when more has arrived by the time the player is back', async () => {
    has([note('PLAYER_JOINED')]);
    await show();
    has([note('PLAYER_LEFT'), note('PLAYER_JOINED')]);

    await comeBack();

    expect(links('New')).toHaveLength(2);
  });

  it('stays as it is when nothing has arrived', async () => {
    has([note('PLAYER_JOINED')]);
    await show();
    vi.mocked(listNotifications).mockClear();

    await comeBack();

    // Only the count was asked for.
    expect(listNotifications).toHaveBeenCalledTimes(1);
  });
});

describe('opening a row', () => {
  it('marks an unread one as read, once', async () => {
    has([note('PLAYER_JOINED'), note('PLAYER_LEFT')]);
    await show();

    await userEvent.click(links('New')[0]!);
    await userEvent.click(links('Earlier')[0]!);

    expect(markNotificationRead).toHaveBeenCalledExactlyOnceWith(1);
    expect(bell()).toHaveAccessibleName('Notifications, 1 new');
  });

  it('sends nothing for a read one', async () => {
    has([seen('PLAYER_JOINED')]);
    await show();

    await userEvent.click(links('Earlier')[0]!);

    expect(markNotificationRead).not.toHaveBeenCalled();
  });

  it('keeps the lowered count when the request fails', async () => {
    has([note('PLAYER_JOINED')]);
    vi.mocked(markNotificationRead).mockRejectedValue(new ApiError(0, {}));
    await show();

    await userEvent.click(links('New')[0]!);

    expect(bell()).toHaveAccessibleName('Notifications');
  });
});

describe('mark all as read', () => {
  it('reads every row, clears the badge and says so', async () => {
    has([note('PLAYER_JOINED'), note('PLAYER_LEFT')]);
    await show();

    await pressMarkAll();

    expect(links('Earlier')).toHaveLength(2);
    expect(bell()).toHaveAccessibleName('Notifications');
    expect(screen.getByText('All marked as read')).toHaveAttribute('role', 'status');
    expect(screen.getByRole('heading', { name: 'Notifications' })).toHaveFocus();
    expect(markAll()).not.toBeInTheDocument();
  });

  it('says why it failed and changes nothing', async () => {
    has([note('PLAYER_JOINED')]);
    vi.mocked(markAllNotificationsRead).mockRejectedValue(new ApiError(0, {}));
    await show();

    await pressMarkAll();

    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(links('New')).toHaveLength(1);
    expect(bell()).toHaveAccessibleName('Notifications, 1 new');
  });

  it('is offered for unread ones on pages still to come', async () => {
    vi.mocked(listNotifications).mockResolvedValue(page([seen('PLAYER_LEFT')], 3, 0, true));
    await show();

    await pressMarkAll();

    expect(markAllNotificationsRead).toHaveBeenCalled();
    expect(bell()).toHaveAccessibleName('Notifications');
  });
});

describe('the bell', () => {
  it.each([
    [0, 'Notifications'],
    [1, 'Notifications, 1 new'],
    [12, 'Notifications, 12 new'],
  ])('with %i unread is named %s', async (count, name) => {
    has([], count);
    await show(false);

    expect(bell()).toHaveAccessibleName(name);
    expect(screen.queryAllByTestId('unread-dot')).toHaveLength(count > 0 ? 1 : 0);
    expect(listNotifications).toHaveBeenCalledWith({ size: 1 });
  });

  it('asks again when the player is back, and keeps the count if that fails', async () => {
    has([], 1);
    await show(false);
    has([], 4);
    await comeBack();
    expect(bell()).toHaveAccessibleName('Notifications, 4 new');
    vi.mocked(listNotifications).mockRejectedValue(new ApiError(0, {}));

    await comeBack();

    expect(bell()).toHaveAccessibleName('Notifications, 4 new');
  });

  it('drops an answer that was asked for before a local change', async () => {
    has([note('PLAYER_JOINED')]);
    await show();
    let answer = () => {};
    vi.mocked(listNotifications).mockReturnValue(
      new Promise((resolve) => (answer = () => resolve(page([], 1)))),
    );
    await comeBack();

    await userEvent.click(links('New')[0]!);
    await act(async () => answer());

    expect(bell()).toHaveAccessibleName('Notifications');
  });
});

describe('tournament notifications', () => {
  const about = (kind: string, actorName: string | null) =>
    describeNotification({
      id: 1,
      kind,
      payload: { tournamentId: 8, opponentId: 2 },
      actorName,
      readAt: null,
      createdAt: '2026-12-28T10:00:00Z',
    });

  it('leads to the tournament whose draw was made', () => {
    const described = about('TOURNAMENT_DRAWN', null);

    expect(described).toMatchObject({
      href: '/tournaments/8',
      before: 'A tournament draw is made. See your matches.',
    });
  });

  it('names the next opponent', () => {
    const described = about('TOURNAMENT_MATCH', 'Boris');

    expect(described).toMatchObject({
      href: '/tournaments/8',
      name: 'Boris',
      before: 'Your next tournament match is against ',
    });
  });
});
