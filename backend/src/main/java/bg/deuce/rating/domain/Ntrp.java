package bg.deuce.rating.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** The self-rated NTRP level. Only 2.5 to 5.0 in steps of 0.5 is accepted. */
public final class Ntrp {

  public static final BigDecimal MIN = new BigDecimal("2.5");
  public static final BigDecimal MAX = new BigDecimal("5.0");
  public static final BigDecimal STEP = new BigDecimal("0.5");

  // Doubling turns "a multiple of 0.5" into "a whole number", which BigDecimal checks exactly.
  private static final BigDecimal TWO = BigDecimal.valueOf(2);

  // Matches the numeric(2,1) database column.
  private static final int SCALE = 1;

  private Ntrp() {}

  /** Returns the value with scale 1 (for example 3.50 becomes 3.5), or throws if it is invalid. */
  public static BigDecimal validate(BigDecimal ntrp) {
    if (ntrp == null) {
      throw new InvalidNtrpException("NTRP is required");
    }
    boolean inRange = ntrp.compareTo(MIN) >= 0 && ntrp.compareTo(MAX) <= 0;
    // Range first: arithmetic on a value such as 1e999999999 would not finish.
    if (!inRange || ntrp.multiply(TWO).remainder(BigDecimal.ONE).signum() != 0) {
      throw new InvalidNtrpException(
          "NTRP must be between %s and %s in steps of 0.5".formatted(MIN, MAX));
    }
    return ntrp.setScale(SCALE, RoundingMode.UNNECESSARY);
  }
}
