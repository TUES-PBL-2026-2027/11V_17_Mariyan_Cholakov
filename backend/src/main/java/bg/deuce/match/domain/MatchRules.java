package bg.deuce.match.domain;

import java.time.Duration;

/** The numbers behind a tennis score and the time a score waits for confirmation. */
public final class MatchRules {

  public static final Duration AUTO_CONFIRM_AFTER = Duration.ofHours(48);
  // How many due matches one pass of the auto-confirm job reads at a time.
  public static final int AUTO_CONFIRM_BATCH = 100;
  // How long after a game starts its players may still enter the result.
  public static final Duration RESULT_ENTRY_WINDOW = Duration.ofDays(7);
  // How far back a group admin may enter a match that was not played through a game post.
  public static final Duration PAST_RESULT_MAX_AGE = Duration.ofDays(365);
  // How many of the latest matches between two players a player page lists.
  public static final int HEAD_TO_HEAD_RECENT = 5;
  public static final int GAMES_TO_WIN_SET = 6;
  public static final int TIEBREAK_AT = 6;
  public static final int MAX_GAMES_IN_SET = 7;
  public static final int TIEBREAK_POINTS = 7;
  public static final int MATCH_TIEBREAK_POINTS = 10;
  public static final int MIN_POINT_LEAD = 2;
  // No tiebreak is played this long, and the columns that hold the points are small.
  public static final int MAX_TIEBREAK_POINTS = 99;
  public static final int SETS_TO_WIN = 2;
  public static final int MAX_SETS = 3;
  public static final int MIN_SETS = 1;
  public static final int FIRST_SIDE = 1;
  public static final int SECOND_SIDE = 2;

  private MatchRules() {}
}
