package bg.deuce.tournament.domain;

import java.time.LocalDate;
import java.time.LocalTime;

/** What an admin chooses for the draw; the day is the tournament's. */
public record DrawRequested(int courts, LocalTime firstMatchAt, int matchMinutes) {

  public DrawSettings on(LocalDate startsOn) {
    return new DrawSettings(courts, startsOn, firstMatchAt, matchMinutes);
  }
}
