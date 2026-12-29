package bg.deuce.tournament.domain;

import java.time.LocalDate;
import java.time.ZoneId;

/** The calendar a tournament is planned in. */
public final class TournamentDates {

  public static final ZoneId ZONE = ZoneId.of("Europe/Sofia");
  public static final int MAX_DAYS_AHEAD = 365;

  private TournamentDates() {}

  static void requireNotTooFarAhead(LocalDate startsOn, LocalDate today) {
    if (startsOn.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
      throw new InvalidTournamentException(
          "A tournament starts at most %d days ahead".formatted(MAX_DAYS_AHEAD));
    }
  }
}
