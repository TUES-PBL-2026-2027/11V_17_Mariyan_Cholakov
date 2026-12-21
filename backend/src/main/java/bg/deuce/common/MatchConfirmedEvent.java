package bg.deuce.common;

import java.time.Instant;
import java.util.List;
import java.util.stream.Stream;

/**
 * Published when a match starts to count. It carries everything a listener needs, so the rating,
 * reliability and notification features never call back into the match feature. The format is its
 * name, "SINGLES" or "DOUBLES"; the sides are user ids, and the winner is side 1 or 2. The games
 * are those each side won over the whole match, a match tiebreak counting as one game. The game
 * post id is null for a match that did not come from a game post, such as a past result.
 */
public record MatchConfirmedEvent(
    Long matchId,
    String format,
    List<Long> side1,
    List<Long> side2,
    int winnerSide,
    int side1Games,
    int side2Games,
    Instant confirmedAt,
    Long gamePostId) {

  /** The format name of a singles match, the only kind that is rated. */
  public static final String SINGLES = "SINGLES";

  private static final int FIRST_SIDE = 1;

  public boolean isSingles() {
    return SINGLES.equals(format);
  }

  public boolean isFromGame() {
    return gamePostId != null;
  }

  public List<Long> players() {
    return Stream.concat(side1.stream(), side2.stream()).toList();
  }

  public List<Long> winners() {
    return firstSideWon() ? side1 : side2;
  }

  public List<Long> losers() {
    return firstSideWon() ? side2 : side1;
  }

  public int winnerGames() {
    return firstSideWon() ? side1Games : side2Games;
  }

  public int loserGames() {
    return firstSideWon() ? side2Games : side1Games;
  }

  private boolean firstSideWon() {
    return winnerSide == FIRST_SIDE;
  }
}
