package bg.deuce.tournament.domain;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.List;

/**
 * What a new slot of a match may not do: lie in the past, share a court with another match, give a
 * player two matches at once, or break the order of the matches that feed one another. A
 * walked-over match was not played, so only its court is still taken.
 */
public final class SlotRules {

  // Well past the last match of a tournament that starts as late as one may.
  private static final Duration MAX_AHEAD = Duration.ofDays(2L * TournamentDates.MAX_DAYS_AHEAD);

  private SlotRules() {}

  /** Asked before the slot is built, which would overflow on an absurd time. */
  public static void requireWithinReach(Instant startsAt, Instant now) {
    if (startsAt.isAfter(now.plus(MAX_AHEAD))) {
      throw new InvalidTournamentException("A match cannot be moved that far ahead");
    }
  }

  /** A draw may not put a match in the past. */
  public static void requireDrawnAhead(Collection<Slot> slots, Instant now) {
    if (slots.stream().anyMatch(slot -> slot.startsAt().isBefore(now))) {
      throw new TournamentStateException("The first match would start in the past");
    }
  }

  /** Only a new time has to be ahead: a match that has started may still change court. */
  public static void requireNewTimeAhead(Slot current, Slot moved, Instant now) {
    boolean retimed = !moved.startsAt().equals(current.startsAt());
    if (retimed && moved.startsAt().isBefore(now)) {
      throw new InvalidTournamentException("A match cannot be moved into the past");
    }
  }

  public static void requireFits(TournamentMatch moved, Slot slot, List<TournamentMatch> draw) {
    for (TournamentMatch other : draw) {
      if (other.getId().equals(moved.getId())) {
        continue;
      }
      requireCourtFree(slot, other);
      if (!other.isWalkover()) {
        requirePlayersFree(moved, slot, other);
        requireOrder(moved, slot, other);
      }
    }
  }

  // The database refuses the same label twice; this also catches one written in another case.
  private static void requireCourtFree(Slot slot, TournamentMatch other) {
    boolean sameCourt = slot.courtLabel().equalsIgnoreCase(other.slot().courtLabel());
    if (sameCourt && slot.overlaps(other.slot())) {
      throw new TournamentStateException("That court is taken at that time");
    }
  }

  private static void requirePlayersFree(TournamentMatch moved, Slot slot, TournamentMatch other) {
    boolean sharesPlayer = moved.playerIds().stream().anyMatch(other::isPlayer);
    if (sharesPlayer && slot.overlaps(other.slot())) {
      throw new TournamentStateException("One of the players has another match at that time");
    }
  }

  private static void requireOrder(TournamentMatch moved, Slot slot, TournamentMatch other) {
    boolean feedsMoved = moved.getId().equals(other.getNextMatchId());
    if (feedsMoved && slot.startsAt().isBefore(other.slot().endsAt())) {
      throw new TournamentStateException("A match that decides this one has not ended by then");
    }
    boolean isNext = other.getId().equals(moved.getNextMatchId());
    if (isNext && slot.endsAt().isAfter(other.slot().startsAt())) {
      throw new TournamentStateException("The next match starts before this one would end");
    }
  }
}
