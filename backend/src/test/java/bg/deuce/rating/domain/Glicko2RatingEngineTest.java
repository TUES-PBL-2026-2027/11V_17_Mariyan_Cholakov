package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.util.List;
import org.junit.jupiter.api.Test;

class Glicko2RatingEngineTest {

  private final Glicko2RatingEngine engine = new Glicko2RatingEngine();

  @Test
  void rate_paperExample_matchesPublishedResult() {
    Glicko2Rating player = new Glicko2Rating(1500, 200, 0.06);
    List<GameOutcome> outcomes =
        List.of(
            new GameOutcome(new Glicko2Rating(1400, 30, 0.06), 1),
            new GameOutcome(new Glicko2Rating(1550, 100, 0.06), 0),
            new GameOutcome(new Glicko2Rating(1700, 300, 0.06), 0));

    Glicko2Rating result = engine.rate(player, outcomes);

    assertThat(result.rating()).isCloseTo(1464.06, within(0.01));
    assertThat(result.deviation()).isCloseTo(151.52, within(0.01));
    assertThat(result.volatility()).isCloseTo(0.05999, within(0.00001));
  }

  @Test
  void rate_winAgainstStrongerPlayer_gainsMoreThanAgainstWeaker() {
    Glicko2Rating player = new Glicko2Rating(1500, 100, 0.06);

    double againstStronger = gain(player, new Glicko2Rating(1700, 100, 0.06), 1);
    double againstWeaker = gain(player, new Glicko2Rating(1300, 100, 0.06), 1);

    assertThat(againstStronger).isGreaterThan(againstWeaker);
  }

  @Test
  void rate_newPlayerAndEstablishedPlayer_newPlayerMovesMore() {
    Glicko2Rating opponent = new Glicko2Rating(1500, 100, 0.06);

    double newcomer = gain(new Glicko2Rating(1500, 350, 0.06), opponent, 1);
    double established = gain(new Glicko2Rating(1500, 50, 0.06), opponent, 1);

    assertThat(newcomer).isGreaterThan(established);
  }

  @Test
  void rate_win_raisesRating() {
    Glicko2Rating equal = new Glicko2Rating(1500, 200, 0.06);

    assertThat(gain(equal, equal, 1)).isPositive();
  }

  @Test
  void rate_loss_lowersRating() {
    Glicko2Rating equal = new Glicko2Rating(1500, 200, 0.06);

    assertThat(gain(equal, equal, 0)).isNegative();
  }

  @Test
  void rate_noGames_growsDeviationAndKeepsRating() {
    Glicko2Rating player = new Glicko2Rating(1500, 100, 0.06);

    Glicko2Rating result = engine.rate(player, List.of());

    assertThat(result.rating()).isEqualTo(1500);
    assertThat(result.volatility()).isEqualTo(0.06);
    assertThat(result.deviation()).isGreaterThan(100);
  }

  @Test
  void rate_noGamesAtStartingDeviation_capsDeviation() {
    Glicko2Rating newcomer = new Glicko2Rating(1500, 350, 0.06);

    Glicko2Rating result = engine.rate(newcomer, List.of());

    assertThat(result.deviation()).isEqualTo(350);
  }

  @Test
  void rate_upsetWhenVolatilityStartsHigh_stillConverges() {
    Glicko2Rating player = new Glicko2Rating(1500, 30, 0.06);
    GameOutcome shock = new GameOutcome(new Glicko2Rating(2500, 30, 0.06), 1);

    Glicko2Rating result = engine.rate(player, List.of(shock));

    assertThat(result.volatility()).isGreaterThan(0.06);
    assertThat(result.rating()).isGreaterThan(1500);
  }

  private double gain(Glicko2Rating player, Glicko2Rating opponent, double score) {
    List<GameOutcome> outcomes = List.of(new GameOutcome(opponent, score));
    return engine.rate(player, outcomes).rating() - player.rating();
  }
}
