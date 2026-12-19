package bg.deuce.rating.domain;

import java.math.BigDecimal;

/**
 * The Glicko-2 values a new player starts with, derived from the self-rated NTRP: {@code rating =
 * 1500 + (ntrp - 3.5) * 300}, with a wide deviation because nothing is known about the player yet.
 */
public record StartingRating(BigDecimal rating, BigDecimal deviation, BigDecimal volatility) {

  static final BigDecimal MIDDLE_RATING = new BigDecimal("1500");
  static final BigDecimal MIDDLE_NTRP = new BigDecimal("3.5");
  static final BigDecimal RATING_PER_NTRP_POINT = new BigDecimal("300");
  static final BigDecimal INITIAL_DEVIATION = new BigDecimal("350.00");
  static final BigDecimal INITIAL_VOLATILITY = new BigDecimal("0.060000");

  /** Throws {@link InvalidNtrpException} when the NTRP is not a valid level. */
  public static StartingRating fromNtrp(BigDecimal ntrp) {
    BigDecimal valid = Ntrp.validate(ntrp);
    BigDecimal rating =
        MIDDLE_RATING.add(valid.subtract(MIDDLE_NTRP).multiply(RATING_PER_NTRP_POINT));
    return new StartingRating(rating.setScale(2), INITIAL_DEVIATION, INITIAL_VOLATILITY);
  }
}
