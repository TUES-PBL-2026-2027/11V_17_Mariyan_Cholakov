package bg.deuce.game.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

/** One player's place in one game. The join time is the row's {@code createdAt}. */
@Entity
@Table(name = "game_participants")
public class GameParticipant extends BaseEntity {

  @Column(name = "game_post_id", nullable = false, updatable = false)
  private Long gamePostId;

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  // Null while the player is in the game.
  @Column(name = "left_at")
  private Instant leftAt;

  protected GameParticipant() {
    // Required by JPA.
  }

  public static GameParticipant of(Long gamePostId, Long userId) {
    var participant = new GameParticipant();
    participant.gamePostId = gamePostId;
    participant.userId = userId;
    return participant;
  }

  public void leave(Instant now) {
    this.leftAt = now;
  }

  /** A player keeps one row per game, so coming back reuses it. */
  public void rejoin() {
    this.leftAt = null;
  }

  public boolean isActive() {
    return leftAt == null;
  }

  public Long getGamePostId() {
    return gamePostId;
  }

  public Long getUserId() {
    return userId;
  }
}
