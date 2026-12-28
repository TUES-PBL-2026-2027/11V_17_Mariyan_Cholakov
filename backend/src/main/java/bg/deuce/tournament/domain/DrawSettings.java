package bg.deuce.tournament.domain;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** The courts, the first day and time, and how long a match gets. */
public record DrawSettings(
    int courts, LocalDate startsOn, LocalTime firstMatchAt, int matchMinutes) {

  public static final int MIN_COURTS = 1;
  public static final int MAX_COURTS = 8;
  public static final LocalTime DAY_ENDS_AT = LocalTime.of(22, 0);
  private static final List<Integer> MATCH_LENGTHS = List.of(60, 90, 120);

  public DrawSettings {
    if (courts < MIN_COURTS || courts > MAX_COURTS) {
      throw new InvalidTournamentException(
          "A draw uses between %d and %d courts".formatted(MIN_COURTS, MAX_COURTS));
    }
    if (!MATCH_LENGTHS.contains(matchMinutes)) {
      throw new InvalidTournamentException("A match lasts 60, 90 or 120 minutes");
    }
    // Otherwise no match would ever fit into a day.
    if (Duration.between(firstMatchAt, DAY_ENDS_AT).toMinutes() < matchMinutes) {
      throw new InvalidTournamentException("The first match must end by " + DAY_ENDS_AT);
    }
  }

  public Duration matchLength() {
    return Duration.ofMinutes(matchMinutes);
  }
}
