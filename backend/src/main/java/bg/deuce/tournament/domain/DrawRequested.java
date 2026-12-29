package bg.deuce.tournament.domain;

import java.time.LocalDate;
import java.time.LocalTime;

/** What an admin chooses for the draw. A null day keeps the tournament's. */
public record DrawRequested(
    int courts, LocalTime firstMatchAt, int matchMinutes, LocalDate startsOn) {

  public DrawSettings on(LocalDate planned) {
    LocalDate day = startsOn == null ? planned : startsOn;
    return new DrawSettings(courts, day, firstMatchAt, matchMinutes);
  }
}
