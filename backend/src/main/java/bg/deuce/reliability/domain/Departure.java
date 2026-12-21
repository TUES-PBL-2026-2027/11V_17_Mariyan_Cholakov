package bg.deuce.reliability.domain;

import java.time.Instant;

/**
 * A player pulling out of a game: leaving it, or the author cancelling it. {@code othersWaiting}
 * tells whether anyone else was counting on the game, since pulling out of an empty one costs
 * nobody anything.
 */
public record Departure(
    Long userId, Long gamePostId, Instant startsAt, Instant at, boolean othersWaiting) {

  /** Less than 24 hours before the start, and with someone left waiting. */
  public boolean isLateCancel() {
    return othersWaiting && at.isAfter(startsAt.minus(ReliabilityRules.LATE_CANCEL_WINDOW));
  }
}
