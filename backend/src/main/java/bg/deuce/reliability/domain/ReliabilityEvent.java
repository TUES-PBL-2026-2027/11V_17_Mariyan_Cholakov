package bg.deuce.reliability.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

/** The record of one score change. The score is never rebuilt from these; it is moved directly. */
@Entity
@Table(name = "reliability_events")
public class ReliabilityEvent extends BaseEntity {

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  @Column(name = "game_post_id", nullable = false, updatable = false)
  private Long gamePostId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, updatable = false)
  private ReliabilityKind kind;

  // The other player for a no-show; null when the system records it.
  @Column(name = "reported_by", updatable = false)
  private Long reportedBy;

  protected ReliabilityEvent() {
    // Required by JPA.
  }

  public static ReliabilityEvent of(ReliabilityChange change) {
    var event = new ReliabilityEvent();
    event.userId = change.userId();
    event.gamePostId = change.gamePostId();
    event.kind = change.kind();
    event.reportedBy = change.reportedBy();
    return event;
  }
}
