package bg.deuce.rating.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * The NTRP level a rating has reached and how far it is to the next one: the inverse of {@link
 * StartingRating#fromNtrp}. The next level is null at the top one.
 */
public record LevelProgress(BigDecimal level, BigDecimal nextLevel, int percent) {

  private static final int COMPLETE_PERCENT = 100;

  public static LevelProgress ofRating(BigDecimal rating) {
    BigDecimal level = levelReached(rating);
    if (level.compareTo(Ntrp.MAX) == 0) {
      return new LevelProgress(level, null, COMPLETE_PERCENT);
    }
    BigDecimal nextLevel = level.add(Ntrp.STEP);
    return new LevelProgress(level, nextLevel, percentBetween(level, nextLevel, rating));
  }

  // Walks down the levels instead of solving the formula for the NTRP, which would need a division
  // that is not exact. A rating under the lowest level still counts as that level.
  private static BigDecimal levelReached(BigDecimal rating) {
    BigDecimal level = Ntrp.MAX;
    while (level.compareTo(Ntrp.MIN) > 0 && startOf(level).compareTo(rating) > 0) {
      level = level.subtract(Ntrp.STEP);
    }
    return level;
  }

  // Rounded down, so 100 never shows before the next level is reached.
  private static int percentBetween(BigDecimal level, BigDecimal nextLevel, BigDecimal rating) {
    BigDecimal start = startOf(level);
    BigDecimal gained = rating.subtract(start).max(BigDecimal.ZERO);
    return gained
        .multiply(BigDecimal.valueOf(COMPLETE_PERCENT))
        .divide(startOf(nextLevel).subtract(start), 0, RoundingMode.DOWN)
        .intValueExact();
  }

  private static BigDecimal startOf(BigDecimal level) {
    return StartingRating.fromNtrp(level).rating();
  }
}
