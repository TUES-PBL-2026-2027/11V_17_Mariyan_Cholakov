package bg.deuce.match.domain;

import java.time.Instant;

/**
 * What can happen to a match in one status. A state allows a move by overriding it; every other
 * move is refused.
 */
public interface MatchState {

  /** Whether the entered score waits for a player to confirm or dispute it. */
  default boolean awaitsAnswer() {
    return false;
  }

  /** Whether a proposed score waits for the other side to accept or reject it. */
  default boolean awaitsDisputeAnswer() {
    return false;
  }

  default void confirm(Match match, Long userId, Instant now) {
    throw refuse("confirm", match);
  }

  /** A confirmation by someone who organises the match instead of playing on the other side. */
  default void confirmByOrganiser(Match match, Long userId, Instant now) {
    throw refuse("confirm", match);
  }

  /** The dispute is the one just raised against the entered score. */
  default void dispute(Match match, Dispute dispute, Instant now) {
    throw refuse("dispute", match);
  }

  default void acceptDispute(Match match, Dispute dispute, PlayerAnswer answer) {
    throw refuse("accept a proposal for", match);
  }

  default void rejectDispute(Match match, Dispute dispute, PlayerAnswer answer) {
    throw refuse("reject a proposal for", match);
  }

  /** Ends a wait nobody answered. The dispute is null for a match that has none. */
  default void autoConfirm(Match match, Dispute dispute, Instant now) {
    throw refuse("auto-confirm", match);
  }

  private static IllegalMatchTransitionException refuse(String action, Match match) {
    return new IllegalMatchTransitionException(action, match.getStatus());
  }
}
