import type { ComponentProps } from 'react';
import type { Icon } from '@/components/Icon';
import type { Notification, NotificationPayload } from '@/lib/api';
import { aroundName, t } from '@/lib/messages';

type IconName = ComponentProps<typeof Icon>['name'];
type MessageKey = Parameters<typeof t>[0];

export interface Described {
  href: string;
  icon: IconName;
  /** The actor's name, to be set apart, or null when the sentence has none. */
  name: string | null;
  before: string;
  after: string;
}

interface Kind {
  icon: IconName;
  about: 'gameId' | 'matchId' | 'tournamentId';
  /** The sentence with {name} in it. */
  named?: MessageKey;
  unnamed: MessageKey;
  /** For when the payload says that nobody did it. */
  byNobody?: { id: keyof NotificationPayload; key: MessageKey };
}

// A Map, because the kind comes from the server and must not reach Object.prototype.
const KINDS = new Map<string, Kind>([
  [
    'PLAYER_JOINED',
    {
      icon: 'groups',
      about: 'gameId',
      named: 'notifications.joined',
      unnamed: 'notifications.someoneJoined',
    },
  ],
  [
    'PLAYER_LEFT',
    {
      icon: 'groups',
      about: 'gameId',
      named: 'notifications.left',
      unnamed: 'notifications.someoneLeft',
    },
  ],
  [
    'GAME_CANCELLED',
    {
      icon: 'calendar',
      about: 'gameId',
      named: 'notifications.cancelled',
      unnamed: 'notifications.someoneCancelled',
      byNobody: { id: 'cancelledById', key: 'notifications.groupDeleted' },
    },
  ],
  [
    'SCORE_TO_CONFIRM',
    {
      icon: 'check',
      about: 'matchId',
      named: 'notifications.toConfirm',
      unnamed: 'notifications.someToConfirm',
    },
  ],
  [
    'SCORE_DISPUTED',
    {
      icon: 'flag',
      about: 'matchId',
      named: 'notifications.disputed',
      unnamed: 'notifications.someDisputed',
    },
  ],
  [
    'DISPUTE_SETTLED',
    {
      icon: 'flag',
      about: 'matchId',
      named: 'notifications.accepted',
      unnamed: 'notifications.someoneAccepted',
      byNobody: { id: 'settledById', key: 'notifications.timedOut' },
    },
  ],
  ['MATCH_VOIDED', { icon: 'flag', about: 'matchId', unnamed: 'notifications.voided' }],
  ['TOURNAMENT_DRAWN', { icon: 'calendar', about: 'tournamentId', unnamed: 'notifications.drawn' }],
  [
    'TOURNAMENT_MATCH',
    {
      icon: 'court',
      about: 'tournamentId',
      named: 'notifications.nextMatch',
      unnamed: 'notifications.nextMatchSet',
    },
  ],
]);

const PATHS = { gameId: '/games', matchId: '/matches', tournamentId: '/tournaments' };

function sentence(kind: Kind, { payload, actorName }: Notification) {
  const alone = (key: MessageKey) => ({ name: null, before: t(key), after: '' });
  if (kind.byNobody && payload[kind.byNobody.id] === undefined) return alone(kind.byNobody.key);
  if (actorName === null || !kind.named) return alone(kind.unnamed);
  const [before, after] = aroundName(kind.named);
  return { name: actorName, before, after };
}

/** Null for a kind this version of the app doesn't know, or one that says not what it is about. */
export function describeNotification(notification: Notification): Described | null {
  const kind = KINDS.get(notification.kind);
  const id = kind && notification.payload[kind.about];
  if (!kind || id === undefined) return null;
  const href = `${PATHS[kind.about]}/${id}`;
  return { href, icon: kind.icon, ...sentence(kind, notification) };
}
