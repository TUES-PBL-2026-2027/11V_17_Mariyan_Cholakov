package bg.deuce.tournament.web;

import bg.deuce.tournament.domain.DrawRequested;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;

public record DrawRequest(
    @NotNull Integer courts, @NotNull LocalTime firstMatchAt, @NotNull Integer matchMinutes) {

  DrawRequested toDraw() {
    return new DrawRequested(courts, firstMatchAt, matchMinutes);
  }
}
