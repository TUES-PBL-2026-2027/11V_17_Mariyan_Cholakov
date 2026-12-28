package bg.deuce.tournament.domain;

import java.time.Duration;
import java.time.Instant;

/** A court and the time on it. */
public record Slot(String courtLabel, Instant startsAt, Instant endsAt) {

  // "Court 1 " and "Court 1" are one court.
  public Slot {
    courtLabel = courtLabel.strip();
  }

  public boolean overlaps(Slot other) {
    return startsAt.isBefore(other.endsAt) && other.startsAt.isBefore(endsAt);
  }

  /** The same length of time, elsewhere. */
  public Slot movedTo(String court, Instant start) {
    return new Slot(court, start, start.plus(Duration.between(startsAt, endsAt)));
  }
}
