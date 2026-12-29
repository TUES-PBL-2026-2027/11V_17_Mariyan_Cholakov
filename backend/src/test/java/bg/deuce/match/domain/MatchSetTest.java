package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class MatchSetTest {

  @ParameterizedTest
  @CsvSource({"6,0", "6,1", "6,2", "6,3", "6,4", "7,5"})
  void of_validScore_winnerIsFirstSide(int winner, int loser) {
    var set = MatchSet.of(winner, loser);

    assertThat(set.winnerSide()).isEqualTo(1);
    assertThat(set.isMatchTiebreak()).isFalse();
    assertThat(set.getTiebreakSide1()).isNull();
  }

  @ParameterizedTest
  @CsvSource({"0,6", "1,6", "2,6", "3,6", "4,6", "5,7"})
  void of_validScoreReversed_winnerIsSecondSide(int games1, int games2) {
    assertThat(MatchSet.of(games1, games2).winnerSide()).isEqualTo(2);
  }

  @ParameterizedTest
  @CsvSource({"6,5", "5,6", "6,6", "8,6", "6,8", "7,4", "4,7", "5,3", "0,0", "7,7", "8,0", "5,5"})
  void of_impossibleScore_throws(int games1, int games2) {
    assertThatThrownBy(() -> MatchSet.of(games1, games2)).isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void of_negativeGames_throws() {
    assertThatThrownBy(() -> MatchSet.of(6, -1))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("negative");
  }

  @Test
  void of_sevenSixWithoutTiebreak_throws() {
    assertThatThrownBy(() -> MatchSet.of(7, 6))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("tiebreak");
    assertThatThrownBy(() -> MatchSet.of(6, 7)).isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void withTiebreak_sevenSixWonSevenFive_isValid() {
    var set = MatchSet.withTiebreak(7, 6, new Tiebreak(7, 5));

    assertThat(set.winnerSide()).isEqualTo(1);
    assertThat(set.getTiebreakSide1()).isEqualTo(7);
    assertThat(set.getTiebreakSide2()).isEqualTo(5);
  }

  @Test
  void withTiebreak_sixSevenWonBySecondSide_isValid() {
    assertThat(MatchSet.withTiebreak(6, 7, new Tiebreak(3, 7)).winnerSide()).isEqualTo(2);
  }

  @ParameterizedTest
  @CsvSource({"7,0", "7,5", "9,7", "12,10"})
  void withTiebreak_validPoints_isValid(int points1, int points2) {
    assertThat(MatchSet.withTiebreak(7, 6, new Tiebreak(points1, points2)).winnerSide())
        .isEqualTo(1);
  }

  @ParameterizedTest
  @CsvSource({"7,6", "8,5", "10,7", "7,7", "6,4", "8,7", "-1,7"})
  void withTiebreak_sevenSixWithoutWinningByTwo_throws(int points1, int points2) {
    assertThatThrownBy(() -> MatchSet.withTiebreak(7, 6, new Tiebreak(points1, points2)))
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void withTiebreak_wonBySideWithSixGames_throws() {
    assertThatThrownBy(() -> MatchSet.withTiebreak(7, 6, new Tiebreak(5, 7)))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("seven games");
  }

  @ParameterizedTest
  @CsvSource({"6,4", "6,0", "7,5", "6,3"})
  void withTiebreak_pointsOnAnotherScore_throws(int games1, int games2) {
    assertThatThrownBy(() -> MatchSet.withTiebreak(games1, games2, new Tiebreak(7, 5)))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("Tiebreak points");
  }

  @Test
  void withTiebreak_impossibleGames_throws() {
    assertThatThrownBy(() -> MatchSet.withTiebreak(6, 5, new Tiebreak(7, 5)))
        .isInstanceOf(InvalidScoreException.class);
  }

  @ParameterizedTest
  @CsvSource({"10,0", "10,8", "10,5", "12,10", "11,13"})
  void matchTiebreak_validPoints_isValid(int points1, int points2) {
    var set = MatchSet.matchTiebreak(points1, points2);

    assertThat(set.isMatchTiebreak()).isTrue();
    assertThat(set.getGamesSide1()).isNull();
    assertThat(set.getGamesSide2()).isNull();
    assertThat(set.winnerSide()).isEqualTo(points1 > points2 ? 1 : 2);
  }

  @ParameterizedTest
  @CsvSource({"10,9", "13,10", "9,7", "9,9", "10,10", "11,10", "-1,10"})
  void matchTiebreak_invalidPoints_throws(int points1, int points2) {
    assertThatThrownBy(() -> MatchSet.matchTiebreak(points1, points2))
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void tiebreaks_atTheUpperLimit_areValid() {
    assertThat(MatchSet.withTiebreak(7, 6, new Tiebreak(99, 97)).winnerSide()).isEqualTo(1);
    assertThat(MatchSet.matchTiebreak(97, 99).winnerSide()).isEqualTo(2);
  }

  @ParameterizedTest
  @CsvSource({"100,98", "98,100", "40000,39998", "2147483647,2147483645", "2147483647,-2147483648"})
  void tiebreaks_beyondTheUpperLimit_throw(int points1, int points2) {
    assertThatThrownBy(() -> MatchSet.withTiebreak(7, 6, new Tiebreak(points1, points2)))
        .isInstanceOf(InvalidScoreException.class);
    assertThatThrownBy(() -> MatchSet.matchTiebreak(points1, points2))
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void equals_sameScore_isEqual() {
    assertThat(MatchSet.of(6, 4)).isEqualTo(MatchSet.of(6, 4)).hasSameHashCodeAs(MatchSet.of(6, 4));
    assertThat(MatchSet.withTiebreak(7, 6, new Tiebreak(7, 5)))
        .isEqualTo(MatchSet.withTiebreak(7, 6, new Tiebreak(7, 5)));
  }

  @Test
  void equals_differentScore_isNotEqual() {
    assertThat(MatchSet.of(6, 4)).isNotEqualTo(MatchSet.of(6, 3));
    assertThat(MatchSet.withTiebreak(7, 6, new Tiebreak(7, 5)))
        .isNotEqualTo(MatchSet.withTiebreak(7, 6, new Tiebreak(7, 4)));
    assertThat(MatchSet.matchTiebreak(10, 8)).isNotEqualTo(MatchSet.of(6, 4));
  }
}
