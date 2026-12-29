package bg.deuce.rating.domain;

import java.math.BigDecimal;
import java.util.List;

/** A player's current rating and the rated matches that led to it, oldest first. */
public record PlayerRatingHistory(
    BigDecimal rating,
    BigDecimal deviation,
    int ratedMatches,
    boolean provisional,
    List<RatingHistoryEntry> entries) {

  public static PlayerRatingHistory of(Rating current, List<RatingHistory> rows) {
    return new PlayerRatingHistory(
        current.getRating(),
        current.getDeviation(),
        current.getRatedMatches(),
        current.isProvisional(),
        rows.stream().map(RatingHistoryEntry::from).toList());
  }

  /** What others may see: how the rating moved, but not which matches moved it. */
  public PlayerRatingHistory withoutMatchIds() {
    return new PlayerRatingHistory(
        rating,
        deviation,
        ratedMatches,
        provisional,
        entries.stream().map(RatingHistoryEntry::withoutMatchId).toList());
  }
}
