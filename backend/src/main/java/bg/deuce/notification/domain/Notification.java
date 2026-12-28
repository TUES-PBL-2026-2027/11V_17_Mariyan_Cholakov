package bg.deuce.notification.domain;

import bg.deuce.common.BaseEntity;
import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.ScoreDisputedEvent;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Optional;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * A message in one player's bell. The payload holds the ids the client needs to link to what it is
 * about. The created time is set by the database, like every table's.
 */
@Entity
@Table(name = "notifications")
public class Notification extends BaseEntity {

  // The ids of whoever did the thing, read by NotificationKind to find the actor.
  static final String JOINER_ID = "joinerId";
  static final String ENTERED_BY_ID = "enteredById";
  static final String DISPUTED_BY_ID = "disputedById";
  static final String SETTLED_BY_ID = "settledById";
  static final String LEAVER_ID = "leaverId";
  static final String CANCELLED_BY_ID = "cancelledById";
  static final String OPPONENT_ID = "opponentId";

  private static final String GAME_ID = "gameId";
  private static final String MATCH_ID = "matchId";
  private static final String TOURNAMENT_ID = "tournamentId";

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

  public static Notification playerLeft(Long authorId, Long gameId, Long leaverId) {
    return of(authorId, NotificationKind.PLAYER_LEFT, Map.of(GAME_ID, gameId, LEAVER_ID, leaverId));
  }

  public static Notification gameCancelled(Long userId, Long gameId, Long cancelledById) {
    return of(
        userId,
        NotificationKind.GAME_CANCELLED,
        Map.of(GAME_ID, gameId, CANCELLED_BY_ID, cancelledById));
  }

  /** Nobody cancelled it: its group was deleted. */
  public static Notification groupGameCancelled(Long userId, Long gameId) {
    return of(userId, NotificationKind.GAME_CANCELLED, Map.of(GAME_ID, gameId));
  }

  public static Notification scoreToConfirm(Long userId, Long matchId, Long enteredById) {
    return of(
        userId,
        NotificationKind.SCORE_TO_CONFIRM,
        Map.of(MATCH_ID, matchId, ENTERED_BY_ID, enteredById));
  }

  public static Notification scoreDisputed(Long userId, ScoreDisputedEvent disputed) {
    return of(
        userId,
        NotificationKind.SCORE_DISPUTED,
        Map.of(MATCH_ID, disputed.matchId(), DISPUTED_BY_ID, disputed.disputedById()));
  }

  /** Nobody settled it when the proposal was accepted by the deadline passing. */
  public static Notification disputeSettled(Long userId, DisputeSettledEvent settled) {
    Long settledById = settled.settledById();
    Map<String, Object> payload =
        settledById == null
            ? Map.of(MATCH_ID, settled.matchId())
            : Map.of(MATCH_ID, settled.matchId(), SETTLED_BY_ID, settledById);
    return of(userId, NotificationKind.DISPUTE_SETTLED, payload);
  }

  public static Notification matchVoided(Long userId, Long matchId) {
    return of(userId, NotificationKind.MATCH_VOIDED, Map.of(MATCH_ID, matchId));
  }

  public static Notification tournamentDrawn(Long userId, Long tournamentId) {
    return of(userId, NotificationKind.TOURNAMENT_DRAWN, Map.of(TOURNAMENT_ID, tournamentId));
  }

  public static Notification tournamentMatch(Long userId, Long tournamentId, Long opponentId) {
    return of(
        userId,
        NotificationKind.TOURNAMENT_MATCH,
        Map.of(TOURNAMENT_ID, tournamentId, OPPONENT_ID, opponentId));
  }

  /**
   * Who did the thing this is about, if the kind has someone. A payload from before the id was
   * added has none, so it reads as nobody.
   */
  public Optional<Long> actorId() {
    // A jsonb number comes back as Integer or Long depending on its size.
    return kind.actorKey().map(payload::get).map(id -> ((Number) id).longValue());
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
