package bg.deuce.common;

import java.time.Instant;
import java.util.List;

/**
 * Published when a game's author cancels it. {@code otherPlayerIds} are those besides the author
 * who still had a place.
 */
public record GameCancelledEvent(
    Long authorId, Long gameId, Instant startsAt, Instant cancelledAt, List<Long> otherPlayerIds) {

  // Cancelling an empty game lets nobody down.
  public boolean otherPlayersIn() {
    return !otherPlayerIds.isEmpty();
  }
}
