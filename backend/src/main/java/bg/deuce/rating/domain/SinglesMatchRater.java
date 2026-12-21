package bg.deuce.rating.domain;

import java.util.List;

/** Works out both players' new ratings after one singles match. */
public class SinglesMatchRater {

  private final RatingEngine engine;

  public SinglesMatchRater(RatingEngine engine) {
    this.engine = engine;
  }

  /**
   * Each player is rated against the other's values from before the match, as one game in one
   * rating period, so the order of the two calculations does not matter.
   */
  public RatingPair rate(RatingPair before, MatchScores scores) {
    Glicko2Rating winner = against(before.winner(), before.loser(), scores.winner());
    Glicko2Rating loser = against(before.loser(), before.winner(), scores.loser());
    return new RatingPair(
        RatingChange.afterWin(before.winner(), winner),
        RatingChange.afterLoss(before.loser(), loser));
  }

  private Glicko2Rating against(Glicko2Rating player, Glicko2Rating opponent, double score) {
    return engine.rate(player, List.of(new GameOutcome(opponent, score)));
  }
}
