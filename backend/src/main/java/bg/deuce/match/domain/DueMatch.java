package bg.deuce.match.domain;

import java.time.Instant;

/** A match whose wait has ended, and the deadline that ended it. */
public record DueMatch(Long id, Instant confirmDeadline) {

  /** Stands before every match, for reading the due ones from the first. */
  public static final DueMatch BEFORE_ALL = new DueMatch(0L, Instant.EPOCH);
}
