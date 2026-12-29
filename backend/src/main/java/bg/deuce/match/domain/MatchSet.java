package bg.deuce.match.domain;

import static bg.deuce.match.domain.MatchRules.FIRST_SIDE;
import static bg.deuce.match.domain.MatchRules.GAMES_TO_WIN_SET;
import static bg.deuce.match.domain.MatchRules.MATCH_TIEBREAK_POINTS;
import static bg.deuce.match.domain.MatchRules.MAX_GAMES_IN_SET;
import static bg.deuce.match.domain.MatchRules.MAX_TIEBREAK_POINTS;
import static bg.deuce.match.domain.MatchRules.MIN_POINT_LEAD;
import static bg.deuce.match.domain.MatchRules.SECOND_SIDE;
import static bg.deuce.match.domain.MatchRules.TIEBREAK_AT;
import static bg.deuce.match.domain.MatchRules.TIEBREAK_POINTS;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.util.Objects;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * One set of a match: a normal set, a set decided by a tiebreak, or the deciding match tiebreak
 * that stands in for a third set. A set that exists is a valid one.
 */
@Embeddable
public class MatchSet {

  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(name = "games_side1")
  private Integer gamesSide1;

  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(name = "games_side2")
  private Integer gamesSide2;

  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(name = "tiebreak_side1")
  private Integer tiebreakSide1;

  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(name = "tiebreak_side2")
  private Integer tiebreakSide2;

  @Column(name = "is_match_tiebreak", nullable = false)
  private boolean matchTiebreak;

  protected MatchSet() {
    // Required by JPA.
  }

  /** A set won on games alone: 6–0 to 6–4 or 7–5. A 7–6 set needs {@link #withTiebreak}. */
  public static MatchSet of(int games1, int games2) {
    requireValidGames(games1, games2);
    if (isTiebreakSet(games1, games2)) {
      throw new InvalidScoreException("A set that ends 7-6 needs the tiebreak score");
    }
    return build(games1, games2, null);
  }

  /** A 7–6 set with the points of its tiebreak, won by the side that has the seven games. */
  public static MatchSet withTiebreak(int games1, int games2, Tiebreak tiebreak) {
    requireValidGames(games1, games2);
    if (!isTiebreakSet(games1, games2)) {
      throw new InvalidScoreException(
          "Tiebreak points belong only to a set that ends %d-%d"
              .formatted(MAX_GAMES_IN_SET, TIEBREAK_AT));
    }
    requireValidPoints(tiebreak, TIEBREAK_POINTS);
    if ((tiebreak.points1() > tiebreak.points2()) != (games1 > games2)) {
      throw new InvalidScoreException("The tiebreak must be won by the side with seven games");
    }
    return build(games1, games2, tiebreak);
  }

  /** The deciding tiebreak played to ten instead of a third set. It has no games. */
  public static MatchSet matchTiebreak(int points1, int points2) {
    var tiebreak = new Tiebreak(points1, points2);
    requireValidPoints(tiebreak, MATCH_TIEBREAK_POINTS);
    return build(null, null, tiebreak);
  }

  // A set without games is the match tiebreak, as the table's own check says.
  private static MatchSet build(Integer games1, Integer games2, Tiebreak tiebreak) {
    var set = new MatchSet();
    set.gamesSide1 = games1;
    set.gamesSide2 = games2;
    set.tiebreakSide1 = tiebreak == null ? null : tiebreak.points1();
    set.tiebreakSide2 = tiebreak == null ? null : tiebreak.points2();
    set.matchTiebreak = games1 == null;
    return set;
  }

  /** The side, 1 or 2, that won the set. */
  public int winnerSide() {
    Integer first = matchTiebreak ? tiebreakSide1 : gamesSide1;
    Integer second = matchTiebreak ? tiebreakSide2 : gamesSide2;
    return first > second ? FIRST_SIDE : SECOND_SIDE;
  }

  /** Games the side, 1 or 2, won in this set. The match tiebreak is one game for its winner. */
  public int gamesWon(int side) {
    if (matchTiebreak) {
      return winnerSide() == side ? 1 : 0;
    }
    return side == FIRST_SIDE ? gamesSide1 : gamesSide2;
  }

  public boolean isMatchTiebreak() {
    return matchTiebreak;
  }

  public Integer getGamesSide1() {
    return gamesSide1;
  }

  public Integer getGamesSide2() {
    return gamesSide2;
  }

  public Integer getTiebreakSide1() {
    return tiebreakSide1;
  }

  public Integer getTiebreakSide2() {
    return tiebreakSide2;
  }

  private static boolean isTiebreakSet(int games1, int games2) {
    return Math.max(games1, games2) == MAX_GAMES_IN_SET && Math.min(games1, games2) == TIEBREAK_AT;
  }

  private static void requireValidGames(int games1, int games2) {
    int winner = Math.max(games1, games2);
    int loser = Math.min(games1, games2);
    if (loser < 0) {
      throw new InvalidScoreException("Games cannot be negative");
    }
    boolean winsByLead = winner == GAMES_TO_WIN_SET && loser <= GAMES_TO_WIN_SET - MIN_POINT_LEAD;
    boolean winsLate =
        winner == MAX_GAMES_IN_SET && (loser == GAMES_TO_WIN_SET - 1 || loser == TIEBREAK_AT);
    if (!winsByLead && !winsLate) {
      throw new InvalidScoreException(
          "%d-%d is not a possible set score".formatted(games1, games2));
    }
  }

  private static void requireValidPoints(Tiebreak tiebreak, int pointsToWin) {
    int winner = Math.max(tiebreak.points1(), tiebreak.points2());
    int loser = Math.min(tiebreak.points1(), tiebreak.points2());
    if (loser < 0) {
      throw new InvalidScoreException("Tiebreak points cannot be negative");
    }
    if (winner > MAX_TIEBREAK_POINTS) {
      throw new InvalidScoreException(
          "A tiebreak has at most %d points a side".formatted(MAX_TIEBREAK_POINTS));
    }
    // Both are within bounds by now, so the difference cannot overflow.
    int lead = winner - loser;
    boolean reachedTarget = winner >= pointsToWin && lead >= MIN_POINT_LEAD;
    boolean endedAtOnce = winner == pointsToWin || lead == MIN_POINT_LEAD;
    if (!reachedTarget || !endedAtOnce) {
      throw new InvalidScoreException(
          "%d-%d is not a possible tiebreak to %d"
              .formatted(tiebreak.points1(), tiebreak.points2(), pointsToWin));
    }
  }

  @Override
  public boolean equals(Object other) {
    return other instanceof MatchSet set
        && matchTiebreak == set.matchTiebreak
        && Objects.equals(gamesSide1, set.gamesSide1)
        && Objects.equals(gamesSide2, set.gamesSide2)
        && Objects.equals(tiebreakSide1, set.tiebreakSide1)
        && Objects.equals(tiebreakSide2, set.tiebreakSide2);
  }

  @Override
  public int hashCode() {
    return Objects.hash(gamesSide1, gamesSide2, tiebreakSide1, tiebreakSide2, matchTiebreak);
  }
}
