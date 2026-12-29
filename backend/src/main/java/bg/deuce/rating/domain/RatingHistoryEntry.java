package bg.deuce.rating.domain;

import java.math.BigDecimal;
import java.time.Instant;

/** One rated match in a player's history; the change is what the match added or took away. */
public record RatingHistoryEntry(
    Long matchId,
    BigDecimal ratingBefore,
    BigDecimal ratingAfter,
    BigDecimal change,
    Instant ratedAt) {

  public static RatingHistoryEntry from(RatingHistory row) {
    return new RatingHistoryEntry(
        row.getMatchId(),
        row.getRatingBefore(),
        row.getRatingAfter(),
        row.getRatingAfter().subtract(row.getRatingBefore()),
        row.getCreatedAt());
  }

  public RatingHistoryEntry withoutMatchId() {
    return new RatingHistoryEntry(null, ratingBefore, ratingAfter, change, ratedAt);
  }
}
