package bg.deuce.rating.domain;

import static bg.deuce.rating.domain.Glicko2Rules.LOSS_SCORE;
import static bg.deuce.rating.domain.Glicko2Rules.WIN_SCORE;

/**
 * Turns the games won in a match into scores between a plain win and a perfect win. This is not
 * part of Glicko-2: the engine only receives the scores, so it stays the published algorithm.
 */
public final class MarginOfVictory {

  /** What the winner scores even when the games were level, so a win is always worth most. */
  static final double WIN_FLOOR = 0.75;

  private static final double EVEN_SHARE = 0.5;
  private static final double NO_DOMINANCE = 0;
  private static final double FULL_DOMINANCE = 1;

  private MarginOfVictory() {}

  /** Counts every game of the match; a match tiebreak counts as one game for its winner. */
  public static MatchScores scoresFor(int winnerGames, int loserGames) {
    if (winnerGames < 0 || loserGames < 0 || winnerGames + loserGames == 0) {
      throw new IllegalArgumentException(
          "games must not be negative and at least one is needed: %d-%d"
              .formatted(winnerGames, loserGames));
    }
    double share = (double) winnerGames / (winnerGames + loserGames);
    // A tennis winner can win fewer games (0-6 7-6 7-6), so a share below half is clamped.
    double dominance = Math.clamp((share - EVEN_SHARE) / EVEN_SHARE, NO_DOMINANCE, FULL_DOMINANCE);
    double winner = WIN_FLOOR + (WIN_SCORE - WIN_FLOOR) * dominance;
    return new MatchScores(winner, WIN_SCORE + LOSS_SCORE - winner);
  }
}
