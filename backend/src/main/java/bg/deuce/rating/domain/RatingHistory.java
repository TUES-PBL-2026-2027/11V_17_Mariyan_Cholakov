package bg.deuce.rating.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/** What one rated match did to one player's rating. */
@Entity
@Table(name = "rating_history")
public class RatingHistory extends BaseEntity {

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  @Column(name = "match_id", nullable = false, updatable = false)
  private Long matchId;

  @Column(name = "rating_before", nullable = false, updatable = false)
  private BigDecimal ratingBefore;

  @Column(name = "rating_after", nullable = false, updatable = false)
  private BigDecimal ratingAfter;

  @Column(nullable = false, updatable = false)
  private BigDecimal deviation;

  @Column(nullable = false, updatable = false)
  private BigDecimal volatility;

  protected RatingHistory() {
    // Required by JPA.
  }

  /** The rating must already have the match applied; its values become the "after" values. */
  public static RatingHistory of(Long matchId, BigDecimal ratingBefore, Rating after) {
    var entry = new RatingHistory();
    entry.userId = after.getUserId();
    entry.matchId = matchId;
    entry.ratingBefore = ratingBefore;
    entry.ratingAfter = after.getRating();
    entry.deviation = after.getDeviation();
    entry.volatility = after.getVolatility();
    return entry;
  }

  public Long getUserId() {
    return userId;
  }

  public Long getMatchId() {
    return matchId;
  }

  public BigDecimal getRatingBefore() {
    return ratingBefore;
  }

  public BigDecimal getRatingAfter() {
    return ratingAfter;
  }

  public BigDecimal getDeviation() {
    return deviation;
  }

  public BigDecimal getVolatility() {
    return volatility;
  }
}
