package bg.deuce.game.domain;

import java.util.Arrays;
import java.util.Locale;

/** Which of a player's games to list: the ones still to be played out, or the finished ones. */
public enum MyGamesPeriod {
  UPCOMING,
  PAST;

  /** A null value means upcoming. The names are matched in any letter case. */
  public static MyGamesPeriod parse(String requested) {
    if (requested == null) {
      return UPCOMING;
    }
    return Arrays.stream(values())
        .filter(period -> period.name().equals(requested.strip().toUpperCase(Locale.ROOT)))
        .findFirst()
        .orElseThrow(
            () -> new InvalidFeedFilterException("The period must be \"upcoming\" or \"past\""));
  }
}
