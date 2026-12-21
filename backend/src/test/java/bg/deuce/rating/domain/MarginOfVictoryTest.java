package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class MarginOfVictoryTest {

  @Test
  void scoresFor_sixZeroSixZero_isPerfectWin() {
    MatchScores scores = MarginOfVictory.scoresFor(12, 0);

    assertThat(scores.winner()).isEqualTo(1.0);
    assertThat(scores.loser()).isEqualTo(0.0);
  }

  @Test
  void scoresFor_evenGames_givesWinnerFloor() {
    MatchScores scores = MarginOfVictory.scoresFor(12, 12);

    assertThat(scores.winner()).isEqualTo(0.75);
    assertThat(scores.loser()).isEqualTo(0.25);
  }

  @Test
  void scoresFor_winnerWonFewerGames_stillGetsFloor() {
    MatchScores scores = MarginOfVictory.scoresFor(14, 18);

    assertThat(scores.winner()).isEqualTo(0.75);
  }

  @Test
  void scoresFor_clearButNotPerfectWin_isBetweenFloorAndOne() {
    MatchScores scores = MarginOfVictory.scoresFor(12, 4);

    assertThat(scores.winner()).isCloseTo(0.875, within(1e-9));
  }

  @ParameterizedTest
  @CsvSource({"12,0", "12,12", "13,12", "6,4", "14,18"})
  void scoresFor_anyGames_scoresSumToOne(int winnerGames, int loserGames) {
    MatchScores scores = MarginOfVictory.scoresFor(winnerGames, loserGames);

    assertThat(scores.winner() + scores.loser()).isCloseTo(1.0, within(1e-12));
  }

  @ParameterizedTest
  @CsvSource({"-1,6", "6,-1", "0,0"})
  void scoresFor_invalidGames_throws(int winnerGames, int loserGames) {
    assertThatThrownBy(() -> MarginOfVictory.scoresFor(winnerGames, loserGames))
        .isInstanceOf(IllegalArgumentException.class);
  }
}
