package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class GameOutcomeTest {

  @ParameterizedTest
  @ValueSource(doubles = {-0.01, 1.01, Double.NaN})
  void constructor_scoreOutOfRange_throws(double score) {
    Glicko2Rating opponent = new Glicko2Rating(1500, 200, 0.06);

    assertThatThrownBy(() -> new GameOutcome(opponent, score))
        .isInstanceOf(IllegalArgumentException.class);
  }
}
