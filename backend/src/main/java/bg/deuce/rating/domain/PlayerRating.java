package bg.deuce.rating.domain;

import java.math.BigDecimal;

/** A player's current rating and how settled it is. */
public record PlayerRating(BigDecimal rating, int ratedMatches, boolean provisional) {

  public static PlayerRating of(Rating current) {
    return new PlayerRating(
        current.getRating(), current.getRatedMatches(), current.isProvisional());
  }

  /** Null while provisional: the rating is not settled enough to name a level. */
  public LevelProgress levelProgress() {
    return provisional ? null : LevelProgress.ofRating(rating);
  }
}
