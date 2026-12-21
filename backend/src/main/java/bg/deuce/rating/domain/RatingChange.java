package bg.deuce.rating.domain;

/**
 * Friendly amateurs expect a win to feel like a win: whatever the margin-of-victory maths says, a
 * win never lowers the rating and a loss never raises it. The deviation and volatility the engine
 * computed are kept either way.
 */
public final class RatingChange {

  private RatingChange() {}

  public static Glicko2Rating afterWin(Glicko2Rating before, Glicko2Rating computed) {
    return withRating(computed, Math.max(computed.rating(), before.rating()));
  }

  public static Glicko2Rating afterLoss(Glicko2Rating before, Glicko2Rating computed) {
    return withRating(computed, Math.min(computed.rating(), before.rating()));
  }

  private static Glicko2Rating withRating(Glicko2Rating computed, double rating) {
    return new Glicko2Rating(rating, computed.deviation(), computed.volatility());
  }
}
