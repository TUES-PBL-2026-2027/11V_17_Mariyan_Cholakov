package bg.deuce.rating.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

/** A player's current Glicko-2 values. Keyed by a plain user id so rating never depends on user. */
@Entity
@Table(name = "ratings")
public class Rating extends BaseEntity {

  /** A player with fewer rated matches is still settling in; leaderboards leave them out. */
  public static final int PROVISIONAL_MATCHES = 3;

  // The scales of the numeric columns, so a value read back equals the value kept in memory.
  private static final int RATING_SCALE = 2;
  private static final int DEVIATION_SCALE = 2;
  private static final int VOLATILITY_SCALE = 6;

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  @Column(nullable = false)
  private BigDecimal rating;

  @Column(nullable = false)
  private BigDecimal deviation;

  @Column(nullable = false)
  private BigDecimal volatility;

  @Column(name = "rated_matches", nullable = false)
  private int ratedMatches;

  // Set from the injected Clock, not the column default, because every later rating update has to
  // set it too.
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  protected Rating() {
    // Required by JPA.
  }

  public static Rating seed(Long userId, StartingRating start, Instant now) {
    var created = new Rating();
    created.userId = userId;
    created.rating = start.rating();
    created.deviation = start.deviation();
    created.volatility = start.volatility();
    created.ratedMatches = 0;
    created.updatedAt = now;
    return created;
  }

  /** The values after a rated match: counts the match and stamps the time. */
  public void apply(Glicko2Rating newValues, Instant now) {
    this.rating = round(newValues.rating(), RATING_SCALE);
    this.deviation = round(newValues.deviation(), DEVIATION_SCALE);
    this.volatility = round(newValues.volatility(), VOLATILITY_SCALE);
    this.ratedMatches++;
    this.updatedAt = now;
  }

  /** The values as the rating engine takes them. */
  public Glicko2Rating toGlicko2() {
    return new Glicko2Rating(
        rating.doubleValue(), deviation.doubleValue(), volatility.doubleValue());
  }

  private static BigDecimal round(double value, int scale) {
    return BigDecimal.valueOf(value).setScale(scale, RoundingMode.HALF_UP);
  }

  public Long getUserId() {
    return userId;
  }

  public BigDecimal getRating() {
    return rating;
  }

  public BigDecimal getDeviation() {
    return deviation;
  }

  public BigDecimal getVolatility() {
    return volatility;
  }

  public int getRatedMatches() {
    return ratedMatches;
  }

  public boolean isProvisional() {
    return ratedMatches < PROVISIONAL_MATCHES;
  }

  public Instant getUpdatedAt() {
    return updatedAt;
  }
}
