package bg.deuce.match.domain;

import java.time.Duration;

/** The numbers behind a tennis score and the time a score waits for confirmation. */
public final class MatchRules {

  public static final Duration AUTO_CONFIRM_AFTER = Duration.ofHours(48);
  public static final int GAMES_TO_WIN_SET = 6;
  public static final int TIEBREAK_AT = 6;
  public static final int MAX_GAMES_IN_SET = 7;
  public static final int TIEBREAK_POINTS = 7;
  public static final int MATCH_TIEBREAK_POINTS = 10;
  public static final int MIN_POINT_LEAD = 2;
  public static final int SETS_TO_WIN = 2;
  public static final int MAX_SETS = 3;
  public static final int MIN_SETS = 1;

  private MatchRules() {}
}
