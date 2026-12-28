package bg.deuce.reliability.domain;

import java.time.Duration;

/**
 * What moves a player's reliability score. The score itself starts at 100 and stays between 0 and
 * 100; those bounds live with the profile, which holds the score.
 */
public final class ReliabilityRules {

  /** Leaving or cancelling closer to the start than this lets the others down. */
  public static final Duration LATE_CANCEL_WINDOW = Duration.ofHours(24);

  public static final int LATE_CANCEL_CHANGE = -10;
  public static final int PLAYED_CHANGE = 2;

  private ReliabilityRules() {}
}
