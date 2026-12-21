package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ScoreTest {

  private static final MatchSet SIDE1_WINS = MatchSet.of(6, 4);
  private static final MatchSet SIDE2_WINS = MatchSet.of(3, 6);

  @Test
  void of_oneSet_isDecided() {
    var score = Score.of(List.of(SIDE1_WINS));

    assertThat(score.winnerSide()).isEqualTo(1);
    assertThat(score.sets()).containsExactly(SIDE1_WINS);
  }

  @Test
  void of_oneSetWonBySecondSide_winnerIsSecondSide() {
    assertThat(Score.of(List.of(SIDE2_WINS)).winnerSide()).isEqualTo(2);
  }

  @Test
  void of_twoStraightSets_winnerIsTheSideThatWonBoth() {
    assertThat(Score.of(List.of(SIDE1_WINS, MatchSet.of(7, 5))).winnerSide()).isEqualTo(1);
    assertThat(Score.of(List.of(SIDE2_WINS, MatchSet.of(1, 6))).winnerSide()).isEqualTo(2);
  }

  @Test
  void of_threeSetsWithNormalDecider_winnerWonTheThird() {
    Score score =
        Score.of(List.of(SIDE1_WINS, SIDE2_WINS, MatchSet.withTiebreak(6, 7, new Tiebreak(4, 7))));

    assertThat(score.winnerSide()).isEqualTo(2);
    assertThat(score.sets()).hasSize(3);
  }

  @Test
  void of_threeSetsWithMatchTiebreak_isValid() {
    var score = Score.of(List.of(SIDE1_WINS, SIDE2_WINS, MatchSet.matchTiebreak(10, 8)));

    assertThat(score.winnerSide()).isEqualTo(1);
  }

  @Test
  void of_oneAllWithNoThirdSet_throws() {
    assertThatThrownBy(() -> Score.of(List.of(SIDE1_WINS, SIDE2_WINS)))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("not decided");
  }

  @Test
  void of_thirdSetAfterTwoStraightSets_throws() {
    assertThatThrownBy(() -> Score.of(List.of(SIDE1_WINS, MatchSet.of(6, 0), SIDE1_WINS)))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("after the match is decided");
  }

  @Test
  void of_matchTiebreakAfterTwoStraightSets_throws() {
    assertThatThrownBy(
            () -> Score.of(List.of(SIDE1_WINS, SIDE1_WINS, MatchSet.matchTiebreak(10, 3))))
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void of_matchTiebreakAsFirstSet_throws() {
    assertThatThrownBy(() -> Score.of(List.of(MatchSet.matchTiebreak(10, 4))))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("third set");
  }

  @Test
  void of_matchTiebreakAsSecondSet_throws() {
    assertThatThrownBy(() -> Score.of(List.of(SIDE1_WINS, MatchSet.matchTiebreak(10, 4))))
        .isInstanceOf(InvalidScoreException.class)
        .hasMessageContaining("third set");
  }

  @Test
  void of_noSets_throws() {
    assertThatThrownBy(() -> Score.of(List.of())).isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void of_fourSets_throws() {
    List<MatchSet> sets = List.of(SIDE1_WINS, SIDE2_WINS, SIDE1_WINS, SIDE2_WINS);

    assertThatThrownBy(() -> Score.of(sets)).isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void sets_returnsUnmodifiableCopy() {
    ArrayList<MatchSet> source = new ArrayList<>(List.of(SIDE1_WINS));
    var score = Score.of(source);
    source.add(SIDE1_WINS);

    assertThat(score.sets()).hasSize(1);
    assertThatThrownBy(() -> score.sets().add(SIDE1_WINS))
        .isInstanceOf(UnsupportedOperationException.class);
  }

  @Test
  void gamesWon_normalSets_addsTheGamesOfEachSide() {
    var score = Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(3, 6), MatchSet.of(6, 0)));

    assertThat(score.gamesWon(1)).isEqualTo(15);
    assertThat(score.gamesWon(2)).isEqualTo(10);
  }

  @Test
  void gamesWon_tiebreakSet_countsTheSevenGamesNotTheTiebreakPoints() {
    Score score =
        Score.of(List.of(MatchSet.withTiebreak(7, 6, new Tiebreak(7, 3)), MatchSet.of(6, 4)));

    assertThat(score.gamesWon(1)).isEqualTo(13);
    assertThat(score.gamesWon(2)).isEqualTo(10);
  }

  @Test
  void gamesWon_matchTiebreak_countsAsOneGameForItsWinner() {
    Score score =
        Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(3, 6), MatchSet.matchTiebreak(7, 10)));

    assertThat(score.gamesWon(1)).isEqualTo(9);
    assertThat(score.gamesWon(2)).isEqualTo(11);
  }
}
