package bg.deuce.match.domain;

import static bg.deuce.match.domain.MatchRules.FIRST_SIDE;
import static bg.deuce.match.domain.MatchRules.MAX_SETS;
import static bg.deuce.match.domain.MatchRules.MIN_SETS;
import static bg.deuce.match.domain.MatchRules.SECOND_SIDE;
import static bg.deuce.match.domain.MatchRules.SETS_TO_WIN;

import java.util.List;
import java.util.Objects;

/** The sets of a finished match. A score that exists has a winner and no set after it. */
public final class Score {

  private final List<MatchSet> sets;

  private Score(List<MatchSet> sets) {
    this.sets = sets;
  }

  public static Score of(List<MatchSet> sets) {
    Objects.requireNonNull(sets, "sets");
    if (sets.size() < MIN_SETS || sets.size() > MAX_SETS) {
      throw new InvalidScoreException(
          "A match has between %d and %d sets".formatted(MIN_SETS, MAX_SETS));
    }
    List<MatchSet> copy = List.copyOf(sets);
    requireMatchTiebreakOnlyAsDecider(copy);
    requireDecidedAtTheEnd(copy);
    return new Score(copy);
  }

  /** The side, 1 or 2, with more sets. */
  public int winnerSide() {
    return setsWon(sets, FIRST_SIDE) > setsWon(sets, SECOND_SIDE) ? FIRST_SIDE : SECOND_SIDE;
  }

  /** Games the side, 1 or 2, won over the whole match; a match tiebreak counts as one game. */
  public int gamesWon(int side) {
    return sets.stream().mapToInt(set -> set.gamesWon(side)).sum();
  }

  public List<MatchSet> sets() {
    return sets;
  }

  private static void requireMatchTiebreakOnlyAsDecider(List<MatchSet> sets) {
    for (var index = 0; index < sets.size(); index++) {
      boolean isDecider = index == MAX_SETS - 1;
      if (sets.get(index).isMatchTiebreak() && !isDecider) {
        throw new InvalidScoreException("A match tiebreak can only replace the third set");
      }
    }
  }

  private static void requireDecidedAtTheEnd(List<MatchSet> sets) {
    List<MatchSet> before = sets.subList(0, sets.size() - 1);
    if (isDecided(before)) {
      throw new InvalidScoreException("No set can be played after the match is decided");
    }
    if (sets.size() > MIN_SETS && !isDecided(sets)) {
      throw new InvalidScoreException("The match is not decided: one side needs two sets");
    }
  }

  private static boolean isDecided(List<MatchSet> sets) {
    return setsWon(sets, FIRST_SIDE) >= SETS_TO_WIN || setsWon(sets, SECOND_SIDE) >= SETS_TO_WIN;
  }

  private static long setsWon(List<MatchSet> sets, int side) {
    return sets.stream().filter(set -> set.winnerSide() == side).count();
  }

  @Override
  public boolean equals(Object other) {
    return other instanceof Score score && sets.equals(score.sets);
  }

  @Override
  public int hashCode() {
    return sets.hashCode();
  }
}
