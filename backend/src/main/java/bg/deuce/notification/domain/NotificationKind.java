package bg.deuce.notification.domain;

/**
 * What a notification is about. The database accepts more kinds (a ranking change, a group invite)
 * for later; only these are produced today.
 */
public enum NotificationKind {
  PLAYER_JOINED,
  SCORE_TO_CONFIRM,
  DISPUTE_SETTLED,
  MATCH_VOIDED
}
