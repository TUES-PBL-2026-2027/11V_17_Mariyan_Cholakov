package bg.deuce.match.domain;

import java.time.Instant;

/**
 * What can happen to a match in one status. A state allows a move by overriding it; every other
 * move is refused.
 */
public interface MatchState {

  /** Whether a player may still confirm or dispute the score. */
  default boolean awaitsAnswer() {
    return false;
  }

  default void confirm(Match match, Long userId, Instant now) {
    throw refuse("confirm", match);
  }

  default void dispute(Match match, Long userId, Instant now) {
    throw refuse("dispute", match);
  }

  default void autoConfirm(Match match, Instant now) {
    throw refuse("auto-confirm", match);
  }

  /** A null corrected score keeps the score that was entered. */
  default void resolve(Match match, Score correctedScore, Instant now) {
    throw refuse("resolve", match);
  }

  default void voidMatch(Match match) {
    throw refuse("void", match);
  }

  private static IllegalMatchTransitionException refuse(String action, Match match) {
    return new IllegalMatchTransitionException(action, match.getStatus());
  }
}
