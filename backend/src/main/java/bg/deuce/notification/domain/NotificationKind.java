package bg.deuce.notification.domain;

import java.util.Optional;

/**
 * What a notification is about. The database accepts more kinds (a ranking change, a group invite)
 * for later; only these are produced today. Each kind knows which payload key holds the id of
 * whoever did the thing, if anyone did.
 */
public enum NotificationKind {
  PLAYER_JOINED(Notification.JOINER_ID),
  SCORE_TO_CONFIRM(Notification.ENTERED_BY_ID),
  SCORE_DISPUTED(Notification.DISPUTED_BY_ID),
  DISPUTE_SETTLED(Notification.SETTLED_BY_ID),
  MATCH_VOIDED(null),
  PLAYER_LEFT(Notification.LEAVER_ID),
  GAME_CANCELLED(Notification.CANCELLED_BY_ID),
  TOURNAMENT_DRAWN(null),
  // Nobody did it, but the name of who is waiting is what the message says.
  TOURNAMENT_MATCH(Notification.OPPONENT_ID);

  private final String actorKey;

  NotificationKind(String actorKey) {
    this.actorKey = actorKey;
  }

  public Optional<String> actorKey() {
    return Optional.ofNullable(actorKey);
  }
}
