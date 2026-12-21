package bg.deuce.notification.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * A message in one player's bell. The payload holds the ids the client needs to link to what it is
 * about. The created time is set by the database, like every table's.
 */
@Entity
@Table(name = "notifications")
public class Notification extends BaseEntity {

  private static final String GAME_ID = "gameId";
  private static final String JOINER_ID = "joinerId";
  private static final String MATCH_ID = "matchId";
  private static final String OUTCOME = "outcome";

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, updatable = false)
  private NotificationKind kind;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(nullable = false, updatable = false)
  private Map<String, Object> payload;

  // Null while unread.
  @Column(name = "read_at")
  private Instant readAt;

  protected Notification() {
    // Required by JPA.
  }

  public static Notification playerJoined(Long authorId, Long gameId, Long joinerId) {
    return of(
        authorId, NotificationKind.PLAYER_JOINED, Map.of(GAME_ID, gameId, JOINER_ID, joinerId));
  }

  public static Notification scoreToConfirm(Long userId, Long matchId) {
    return of(userId, NotificationKind.SCORE_TO_CONFIRM, Map.of(MATCH_ID, matchId));
  }

  public static Notification disputeSettled(Long userId, Long matchId, String outcome) {
    return of(
        userId, NotificationKind.DISPUTE_SETTLED, Map.of(MATCH_ID, matchId, OUTCOME, outcome));
  }

  public static Notification matchVoided(Long userId, Long matchId) {
    return of(userId, NotificationKind.MATCH_VOIDED, Map.of(MATCH_ID, matchId));
  }

  /** Idempotent: a second call keeps the time of the first. */
  public void markRead(Instant now) {
    if (readAt == null) {
      // The column holds microseconds, so a longer time would differ once read back.
      readAt = now.truncatedTo(ChronoUnit.MICROS);
    }
  }

  private static Notification of(Long userId, NotificationKind kind, Map<String, Object> payload) {
    var notification = new Notification();
    notification.userId = userId;
    notification.kind = kind;
    notification.payload = payload;
    return notification;
  }

  public Long getUserId() {
    return userId;
  }

  public NotificationKind getKind() {
    return kind;
  }

  public Map<String, Object> getPayload() {
    return Map.copyOf(payload);
  }

  public Instant getReadAt() {
    return readAt;
  }
}
