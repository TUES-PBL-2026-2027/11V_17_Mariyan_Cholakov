package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class RatingChangeTest {

  private final Glicko2Rating before = new Glicko2Rating(1800, 80, 0.06);

  @Test
  void afterWin_computedRatingLower_keepsOldRatingButNewDeviation() {
    Glicko2Rating computed = new Glicko2Rating(1795, 70, 0.059);

    Glicko2Rating result = RatingChange.afterWin(before, computed);

    assertThat(result).isEqualTo(new Glicko2Rating(1800, 70, 0.059));
  }

  @Test
  void afterWin_computedRatingHigher_keepsComputed() {
    Glicko2Rating computed = new Glicko2Rating(1810, 70, 0.059);

    assertThat(RatingChange.afterWin(before, computed)).isEqualTo(computed);
  }

  @Test
  void afterLoss_computedRatingHigher_keepsOldRatingButNewDeviation() {
    Glicko2Rating computed = new Glicko2Rating(1805, 70, 0.059);

    Glicko2Rating result = RatingChange.afterLoss(before, computed);

    assertThat(result).isEqualTo(new Glicko2Rating(1800, 70, 0.059));
  }

  @Test
  void afterLoss_computedRatingLower_keepsComputed() {
    Glicko2Rating computed = new Glicko2Rating(1790, 70, 0.059);

    assertThat(RatingChange.afterLoss(before, computed)).isEqualTo(computed);
  }

  @Test
  void afterWin_strongPlayerBarelyBeatsWeakOne_neverLosesRating() {
    Glicko2Rating weak = new Glicko2Rating(1200, 80, 0.06);
    MatchScores scores = MarginOfVictory.scoresFor(13, 12);
    Glicko2Rating computed =
        new Glicko2RatingEngine().rate(before, List.of(new GameOutcome(weak, scores.winner())));

    Glicko2Rating result = RatingChange.afterWin(before, computed);

    assertThat(computed.rating()).isLessThan(before.rating());
    assertThat(result.rating()).isEqualTo(before.rating());
  }
}
