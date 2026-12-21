package bg.deuce.rating.domain;

/** One game seen from a player's side: who the opponent was and the score the player got. */
public record GameOutcome(Glicko2Rating opponent, double score) {

  public GameOutcome {
    if (opponent == null) {
      throw new IllegalArgumentException("opponent is required");
    }
    if (!(score >= Glicko2Rules.LOSS_SCORE && score <= Glicko2Rules.WIN_SCORE)) {
      throw new IllegalArgumentException(
          "score must be between %s and %s but was %s"
              .formatted(Glicko2Rules.LOSS_SCORE, Glicko2Rules.WIN_SCORE, score));
    }
  }
}
