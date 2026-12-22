package bg.deuce.match.domain;

import java.util.List;

/**
 * A set as people write it down, from the first side's point of view: games, tiebreak points and
 * whether it is the deciding match tiebreak. {@link #toMatchSet} is the one place that decides
 * which kind of set the numbers describe.
 */
public record SetScore(
    Integer games1, Integer games2, Integer tiebreak1, Integer tiebreak2, Boolean matchTiebreak) {

  // A set sent without the flag is an ordinary set; a primitive would refuse the missing value.
  public SetScore {
    matchTiebreak = Boolean.TRUE.equals(matchTiebreak);
  }

  public static SetScore of(MatchSet set) {
    return new SetScore(
        set.getGamesSide1(),
        set.getGamesSide2(),
        set.getTiebreakSide1(),
        set.getTiebreakSide2(),
        set.isMatchTiebreak());
  }

  /** The same set seen from the other side: games and tiebreak points change places. */
  public SetScore swapped() {
    return new SetScore(games2, games1, tiebreak2, tiebreak1, matchTiebreak);
  }

  /** Checks every set and the match they make up. */
  public static Score toScore(List<SetScore> sets) {
    return Score.of(sets.stream().map(SetScore::toMatchSet).toList());
  }

  /**
   * Mixed or missing numbers are refused here; whether the score is possible is the set's own
   * check.
   */
  public MatchSet toMatchSet() {
    if (matchTiebreak) {
      requireNone(games1, games2, "A match tiebreak has no games");
      requireBoth(tiebreak1, tiebreak2, "A match tiebreak needs the points of both sides");
      return MatchSet.matchTiebreak(tiebreak1, tiebreak2);
    }
    requireBoth(games1, games2, "A set needs the games of both sides");
    if (tiebreak1 == null && tiebreak2 == null) {
      return MatchSet.of(games1, games2);
    }
    requireBoth(tiebreak1, tiebreak2, "A tiebreak needs the points of both sides");
    return MatchSet.withTiebreak(games1, games2, new Tiebreak(tiebreak1, tiebreak2));
  }

  private static void requireBoth(Integer first, Integer second, String message) {
    if (first == null || second == null) {
      throw new InvalidScoreException(message);
    }
  }

  private static void requireNone(Integer first, Integer second, String message) {
    if (first != null || second != null) {
      throw new InvalidScoreException(message);
    }
  }
}
