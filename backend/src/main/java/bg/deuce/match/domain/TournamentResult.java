package bg.deuce.match.domain;

import java.time.Instant;

/** A tournament match's score, entered by one of its two players, whose side is side 1. */
public record TournamentResult(
    Long callerId, Long opponentId, Long groupId, Instant scheduledAt, Score score) {

  /** A match played ahead of its time counts as played now: none can be in the future. */
  public Instant playedAt(Instant now) {
    return scheduledAt.isBefore(now) ? scheduledAt : now;
  }
}
