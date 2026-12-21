package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class SinglesMatchRaterTest {

  private static final Glicko2Rating EVEN = new Glicko2Rating(1500, 200, 0.06);
  private static final Glicko2Rating STRONG = new Glicko2Rating(1700, 100, 0.06);
  private static final Glicko2Rating WEAK = new Glicko2Rating(1000, 50, 0.06);
  private static final MatchScores CLOSE_WIN = MarginOfVictory.scoresFor(7, 6);

  private final RatingEngine engine = new Glicko2RatingEngine();
  private final SinglesMatchRater rater = new SinglesMatchRater(engine);

  @Test
  void rate_equalPlayers_winnerGoesUpAndLoserGoesDown() {
    RatingPair after = rater.rate(new RatingPair(EVEN, EVEN), CLOSE_WIN);

    assertThat(after.winner().rating()).isGreaterThan(EVEN.rating());
    assertThat(after.loser().rating()).isLessThan(EVEN.rating());
  }

  @Test
  void rate_aCloseWinOverAMuchWeakerPlayer_clampsBothRatingsToTheirOldValues() {
    Glicko2Rating computedWinner =
        engine.rate(STRONG, List.of(new GameOutcome(WEAK, CLOSE_WIN.winner())));
    Glicko2Rating computedLoser =
        engine.rate(WEAK, List.of(new GameOutcome(STRONG, CLOSE_WIN.loser())));
    assertThat(computedWinner.rating()).isLessThan(STRONG.rating());
    assertThat(computedLoser.rating()).isGreaterThan(WEAK.rating());

    RatingPair after = rater.rate(new RatingPair(STRONG, WEAK), CLOSE_WIN);

    assertThat(after.winner().rating()).isEqualTo(STRONG.rating());
    assertThat(after.loser().rating()).isEqualTo(WEAK.rating());
    assertThat(after.winner().deviation()).isEqualTo(computedWinner.deviation());
    assertThat(after.loser().deviation()).isEqualTo(computedLoser.deviation());
  }

  @Test
  void rate_ratesEachPlayerAgainstTheOtherOnesValuesFromBeforeTheMatch() {
    RatingPair after = rater.rate(new RatingPair(STRONG, EVEN), CLOSE_WIN);

    Glicko2Rating winnerAgainstOldLoser =
        engine.rate(STRONG, List.of(new GameOutcome(EVEN, CLOSE_WIN.winner())));
    Glicko2Rating loserAgainstOldWinner =
        engine.rate(EVEN, List.of(new GameOutcome(STRONG, CLOSE_WIN.loser())));
    assertThat(after.winner()).isEqualTo(RatingChange.afterWin(STRONG, winnerAgainstOldLoser));
    assertThat(after.loser()).isEqualTo(RatingChange.afterLoss(EVEN, loserAgainstOldWinner));
  }

  @Test
  void rate_aDominantWin_movesTheWinnerMoreThanACloseOne() {
    RatingPair dominant = rater.rate(new RatingPair(EVEN, EVEN), MarginOfVictory.scoresFor(12, 0));
    RatingPair close = rater.rate(new RatingPair(EVEN, EVEN), CLOSE_WIN);

    assertThat(dominant.winner().rating()).isGreaterThan(close.winner().rating());
  }
}
